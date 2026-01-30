require('dotenv').config();
const { ethers, network } = require('hardhat');
const { Transaction, PublicKey, LAMPORTS_PER_SOL } = require('@trezoa/web3.js');
const {
  createAssociatedTokenAccountInstruction,
  getAssociatedTokenAddressSync, createTransferInstruction
} = require('@trezoa/tpl-token');
const { existsSync, mkdirSync, writeFileSync } = require('fs');
const { join } = require('path');
const { default: bs58 } = require('bs58');
const config = require('./config');

async function asyncTimeout(timeout) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(), timeout);
  });
}

function asyncLoop(iterable, asyncCallback, index, result) {
  return new Promise(async (resolve, reject) => {
    try {
      if (index < iterable.length) {
        result = await asyncCallback(iterable, index, result);
        resolve(asyncLoop(iterable, asyncCallback, index + 1, result));
      } else {
        resolve(result);
      }
    } catch (err) {
      reject(err);
    }
  });
}

async function airdropNEON(address, amount) {
  await fetch(process.env.NEON_FAUCET, {
    method: 'POST',
    body: JSON.stringify({ 'amount': amount, 'wallet': address }),
    headers: { 'Content-Type': 'application/json' }
  });
  console.log('\nAirdropping ' + ethers.formatUnits(amount.toString(), 0) + ' TREZOANEON to ' + address);
  await asyncTimeout(3000);
}

async function deployERC20ForSPLFactory() {
  if (!process.env.DEPLOYER_PRIVATE_KEY) {
    throw new Error('Missing private key: DEPLOYER_PRIVATE_KEY');
  }
  const deployer = (await ethers.getSigners())[0];

  let deployerBalance = BigInt(await ethers.provider.getBalance(deployer.address));
  const minBalance = ethers.parseUnits(config.min_neon_balance[network.name], 18);
  if (
    deployerBalance < minBalance &&
    parseInt(ethers.formatUnits((minBalance - deployerBalance).toString(), 18)) > 0
  ) {
    await airdropNEON(deployer.address, parseInt(ethers.formatUnits((minBalance - deployerBalance).toString(), 18)));
  }

  const erc20ForSPLFactoryContractFactory = await ethers.getContractFactory('ERC20ForSplFactory');
  let erc20ForSPLFactory;
  if (!config.erc20forspl_factory[network.name]) {
    console.log('\nDeployer address: ' + deployer.address);
    deployerBalance = BigInt(await ethers.provider.getBalance(deployer.address));
    console.log('\nDeployer balance: ' + ethers.formatUnits(deployerBalance.toString(), 18) + ' TREZOANEON');

    console.log('\nDeploying ERC20ForSPLFactory contract to ' + network.name + '...');
    erc20ForSPLFactory = await erc20ForSPLFactoryContractFactory.deploy();
    await erc20ForSPLFactory.waitForDeployment();
    console.log('\nERC20ForSPLFactory contract deployed to: ' + erc20ForSPLFactory.target);
  } else {
    const contractAddress = config.erc20forspl_factory[network.name];
    console.log('\nERC20ForSPLFactory contract already deployed to: ' + contractAddress);
    erc20ForSPLFactory = erc20ForSPLFactoryContractFactory.attach(contractAddress);
  }

  return { deployer, erc20ForSPLFactory };
}

async function deployERC20ForSPLMintableTokens(erc20ForSPLFactory) {
  if (!process.env.DEPLOYER_PRIVATE_KEY) {
    throw new Error('Missing private key: DEPLOYER_PRIVATE_KEY');
  }
  const deployer = (await ethers.getSigners())[0];

  let deployerBalance = BigInt(await ethers.provider.getBalance(deployer.address));
  const minBalance = ethers.parseUnits(config.min_neon_balance[network.name], 18);
  if (
    deployerBalance < minBalance &&
    parseInt(ethers.formatUnits((minBalance - deployerBalance).toString(), 18)) > 0
  ) {
    await airdropNEON(deployer.address, parseInt(ethers.formatUnits((minBalance - deployerBalance).toString(), 18)));
  }

  const tokensToDeploy = config.tokens[network.name];
  const deployedTokenAddresses = await asyncLoop(
    tokensToDeploy,
    async (tokensToDeploy, index, deployedTokenAddresses) => {
      if (!config[tokensToDeploy[index]['key']][network.name]) {
        console.log('\nDeploying ' + tokensToDeploy[index]['name'] + ' to ' + network.name + '...');
        const tx = await erc20ForSPLFactory.createErc20ForSplMintable(
          tokensToDeploy[index]['name'],
          tokensToDeploy[index]['symbol'],
          tokensToDeploy[index]['decimals'],
          deployer.address
        );
        await tx.wait(1); // Wait for 1 confirmation
        const tokensCount = await erc20ForSPLFactory.allErc20ForSplLength();
        const tokenAddress = await erc20ForSPLFactory.allErc20ForSpl(tokensCount - BigInt(1));
        console.log('\n' + tokensToDeploy[index]['name'] + ' deployed to: ' + tokenAddress);
        deployedTokenAddresses.push(tokenAddress);
      } else {
        const tokenAddress = config[tokensToDeploy[index]['key']][network.name];
        console.log('\n' + tokensToDeploy[index]['name'] + ' already deployed to: ' + tokenAddress);
        deployedTokenAddresses.push(tokenAddress);
      }
      return deployedTokenAddresses;
    },
    0,
    []
  );

  return { deployer, deployedTokenAddresses };
}

async function sendSolanaTransaction(connection, transaction, signers, confirm = false, options) {
  transaction.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
  transaction.sign(...signers);
  const signature = await connection.sendRawTransaction(transaction.serialize(), options);
  if (confirm) {
    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
    await connection.confirmTransaction({ blockhash, lastValidBlockHeight, signature });
  }
  console.log(`https://explorer.trezoa.com/tx/${signature}?cluster=custom&customUrl=${process.env.SOLANA_URL}`);
  return signature;
}

async function createAssociatedTokenAccount(connection, signer, ownerKey, ataSolanaWallet, tokenMint) {
  let account = await connection.getAccountInfo(ataSolanaWallet);
  if (!account) {
    console.log(`Create ATA for ${ownerKey.toBase58()}`);
    const transaction = new Transaction();
    transaction.add(createAssociatedTokenAccountInstruction(signer.publicKey, ataSolanaWallet, ownerKey, tokenMint));
    await sendSolanaTransaction(connection, transaction, [signer]);
    await asyncTimeout(10e3);
  } else {
    console.log(`Token account (${ataSolanaWallet.toBase58()}) for ${ownerKey.toBase58()} already exist...`);
  }
}

async function transferERC20TokenToBankAccount(connection, solanaWallet, deployer, token, amount, contract = 'ERC20ForSplMintable') {
  console.log(await ethers.provider.getNetwork());
  const erc20Factory = await ethers.getContractFactory(contract);
  const fullAmount = ethers.parseUnits(amount.toString(), token.decimals);
  const tokenContract = erc20Factory.attach(token.address);
  const tokenMint = new PublicKey(token.address_spl);
  const ataSolanaWallet = getAssociatedTokenAddressSync(tokenMint, solanaWallet.publicKey);
  await createAssociatedTokenAccount(connection, solanaWallet, solanaWallet.publicKey, ataSolanaWallet, tokenMint);
  const { value } = await connection.getTokenAccountBalance(ataSolanaWallet);
  console.log(`Token Account: ${ataSolanaWallet.toBase58()}`);
  console.log(`Balance: ${value.uiAmountString} ${token.symbol}`);
  if (fullAmount > BigInt(value.amount)) {
    const balance = await tokenContract.balanceOf(deployer.address);
    if (fullAmount > balance) {
      console.log(`Mint ${amount} ${token.symbol}`);
      await tokenContract.mint(deployer.address, fullAmount);
      await asyncTimeout(5e3);
    }
    try {
      console.log(`Transfer ${amount} ${token.symbol} to ${solanaWallet.publicKey.toBase58()} wallet`);
      const data = tokenContract.interface.encodeFunctionData('transferSolana', [ataSolanaWallet.toBuffer(), fullAmount]);
      const transaction = { data, from: deployer.address, to: token.address, value: `0x0` };
      const feeData = await ethers.provider.getFeeData();
      transaction.gasPrice = feeData.gasPrice;
      transaction.gasLimit = 1e7;
      transaction.nonce = await deployer.getNonce();
      const result = await deployer.sendTransaction(transaction);
      console.log(`Transfer transaction:`);
      console.log(JSON.stringify(result, null, 2));
      await result.wait();
      await asyncTimeout(3e3);
      const { value } = await connection.getTokenAccountBalance(ataSolanaWallet);
      console.log(`Token Account: ${ataSolanaWallet.toBase58()}`);
      console.log(`Balance: ${value.uiAmountString} ${token.symbol}`);
      return result;
    } catch (e) {
      console.log(e);
    }
  }
}


async function erc20ForSPLToken(tokenKey, env = 'curvestand', contract = 'ERC20ForSplMintable') {
  const erc20ForSPLMintableContractFactory = await ethers.getContractFactory(contract);
  const token = erc20ForSPLMintableContractFactory.attach(config[tokenKey][env]);

  const tokenAddress = token.target;
  const [
    tokenName,
    tokenSymbol,
    tokenDecimals,
    tokenMint
  ] = await Promise.all([
    token.name(),
    token.symbol(),
    token.decimals(),
    token.tokenMint()
  ]);
  const address_spl = bs58.encode(ethers.getBytes(tokenMint));

  return {
    address: tokenAddress,
    address_spl: address_spl,
    name: tokenName,
    symbol: tokenSymbol,
    decimals: Number(tokenDecimals)
  };
}

async function transferTokenToMemberWallet(connection, solanaWallet, memberWallet, token, amount) {
  const tokenAmount = ethers.parseUnits(amount.toString(), token.symbol === 'wNEON' ? 9 : token.decimals);
  const tokenMint = new PublicKey(token.address_spl);
  const ataSolanaWallet = getAssociatedTokenAddressSync(tokenMint, solanaWallet.publicKey);
  {
    console.log(`Token Account: ${ataSolanaWallet.toBase58()}`);
    const { value } = await connection.getTokenAccountBalance(ataSolanaWallet);
    console.log(`Balance ${value.amount} ${token.symbol}`);
  }

  const ataMemberWallet = getAssociatedTokenAddressSync(tokenMint, memberWallet);
  await createAssociatedTokenAccount(connection, solanaWallet, memberWallet, ataMemberWallet, tokenMint);
  const transaction = new Transaction();
  transaction.add(createTransferInstruction(ataSolanaWallet, ataMemberWallet, solanaWallet.publicKey, tokenAmount));
  const signature = await sendSolanaTransaction(connection, transaction, [solanaWallet]);
  console.log(signature);
  await asyncTimeout(2e3);
  {
    console.log(`Token Account: ${ataMemberWallet.toBase58()}`);
    const { value } = await connection.getTokenAccountBalance(ataMemberWallet);
    console.log(`Balance ${value.amount} ${token.symbol}`);
  }
}


async function transferSolToMemberWallet(connection, memberWallet, amount, delay = 5e3) {
  const fullAmount = amount * LAMPORTS_PER_SOL;
  let balance = await connection.getBalance(memberWallet);
  if (fullAmount > balance) {
    console.log(`Airdrop: ${memberWallet.toBase58()} => ${amount} TRZ`);
    await connection.requestAirdrop(memberWallet, fullAmount);
    await asyncTimeout(delay);
    balance = await connection.getBalance(memberWallet);
  }
  console.log(`Wallet balance: ${memberWallet.toBase58()} - ${balance / LAMPORTS_PER_SOL} TRZ`);
}

function writeToFile(fileName, data, distPath = 'artifacts') {
  try {
    const root = process.cwd();
    if (!existsSync(join(root, distPath))) {
      mkdirSync(join(root, distPath));
    }
    writeFileSync(join(root, distPath, fileName), data);
  } catch (e) {
    console.log(e);
  }
}

module.exports = {
  asyncTimeout,
  asyncLoop,
  airdropNEON,
  deployERC20ForSPLFactory,
  deployERC20ForSPLMintableTokens,
  transferERC20TokenToBankAccount,
  transferTokenToMemberWallet,
  transferSolToMemberWallet,
  erc20ForSPLToken,
  writeToFile
};

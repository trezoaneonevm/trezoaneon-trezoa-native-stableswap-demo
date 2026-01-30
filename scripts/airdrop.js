require('dotenv').config();
const { Connection, PublicKey, Keypair } = require('@trezoa/web3.js');
const { ethers, run } = require('hardhat');
const { default: bs58 } = require('bs58');
const {
  transferERC20TokenToBankAccount,
  erc20ForSPLToken,
  transferTokenToMemberWallet,
  transferSolToMemberWallet,
  airdropNEON,
  asyncTimeout
} = require('./utils');

async function main() {
  await run('compile');
  const network = process.env.HARDHAT_NETWORK;
  const solanaUrl = process.env.SOLANA_URL;
  const connection = new Connection(solanaUrl);
  const solanaWallet = Keypair.fromSecretKey(bs58.decode(process.env.SOLANA_WALLET));
  // await transferSolToMemberWallet(connection, solanaWallet.publicKey, 1);

  const deployer = (await ethers.getSigners())[0];
/*  const admin = (await ethers.getSigners())[1];
  await airdropNEON(deployer.address, 500);
  await airdropNEON(admin.address, 500);*/
  const tokenKeys = [
    // 'token_a',
    // 'token_b',
    // 'token_c',
    'f_usdt',
    'f_usdc',
    'f_wsol',
  ];

  for (const key of tokenKeys) {
    const token = await erc20ForSPLToken(key, network);
    await transferERC20TokenToBankAccount(connection, solanaWallet, deployer, token, 1000000);
    // await asyncTimeout(5e4);
  }
  const memberWallets = JSON.parse(process.env.TEST_SOLANA_WALLETS);
  for (const member of  memberWallets) {
    const memberWallet = new PublicKey(member);
    await transferSolToMemberWallet(connection, memberWallet, 10);
    for (const key of tokenKeys) {
      const token = await erc20ForSPLToken(key);
      await transferTokenToMemberWallet(connection, solanaWallet, memberWallet, token, 1);
    }
  }
}

main().then(() => process.exit(0)).catch((e) => {
  console.log(e);
  process.exit(1);
});

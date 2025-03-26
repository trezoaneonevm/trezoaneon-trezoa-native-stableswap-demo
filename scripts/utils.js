require("dotenv").config()
const {ethers, network} = require("hardhat")
const config = require("./config")

async function asyncTimeout(timeout) {
  return new Promise((resolve) => {
      setTimeout(() => resolve(), timeout)
  })
}

function asyncLoop(iterable, asyncCallback, index, result) {
  return new Promise(async (resolve, reject) => {
    try {
      if(index < iterable.length) {
        result = await asyncCallback(iterable, index, result)
        resolve(asyncLoop(iterable, asyncCallback, index + 1, result))
      } else {
        resolve(result)
      }
    } catch(err) {
      reject(err)
    }
  })
}

async function airdropNEON(address, amount) {
  await fetch(process.env.NEON_FAUCET, {
      method: 'POST',
      body: JSON.stringify({"amount": amount, "wallet": address}),
      headers: { 'Content-Type': 'application/json' }
  })
  console.log("\nAirdropping " + ethers.formatUnits(amount.toString(), 0) + " NEON to " + address)
  await asyncTimeout(3000)
}

async function deployERC20ForSPLFactory() {
  if (!process.env.DEPLOYER_PRIVATE_KEY) {
      throw new Error("Missing private key: DEPLOYER_PRIVATE_KEY")
  }
  const deployer = (await ethers.getSigners())[0]

  let deployerBalance = BigInt(await ethers.provider.getBalance(deployer.address))
  const minBalance = ethers.parseUnits(config.min_neon_balance[network.name], 18)
  if(
      deployerBalance < minBalance &&
      parseInt(ethers.formatUnits((minBalance - deployerBalance).toString(), 18)) > 0
  ) {
      await airdropNEON(deployer.address, parseInt(ethers.formatUnits((minBalance - deployerBalance).toString(), 18)))
  }

  const erc20ForSPLFactoryContractFactory = await ethers.getContractFactory("ERC20ForSplFactory")
  let erc20ForSPLFactory
  if (!config.erc20forspl_factory[network.name]) {
      console.log("\nDeployer address: " + deployer.address)
      deployerBalance = BigInt(await ethers.provider.getBalance(deployer.address))
      console.log("\nDeployer balance: " + ethers.formatUnits(deployerBalance.toString(), 18) + " NEON")

      console.log("\nDeploying ERC20ForSPLFactory contract to " + network.name + "...")
      erc20ForSPLFactory = await erc20ForSPLFactoryContractFactory.deploy()
      await erc20ForSPLFactory.waitForDeployment()
      console.log("\nERC20ForSPLFactory contract deployed to: " + erc20ForSPLFactory.target)
  } else {
      const contractAddress = config.erc20forspl_factory[network.name]
      console.log("\nERC20ForSPLFactory contract already deployed to: " + contractAddress)
      erc20ForSPLFactory = erc20ForSPLFactoryContractFactory.attach(contractAddress)
  }

  return { deployer, erc20ForSPLFactory }
}

async function deployERC20ForSPLMintableTokens(erc20ForSPLFactory) {
  if (!process.env.DEPLOYER_PRIVATE_KEY) {
    throw new Error("Missing private key: DEPLOYER_PRIVATE_KEY")
  }
  const deployer = (await ethers.getSigners())[0]

  let deployerBalance = BigInt(await ethers.provider.getBalance(deployer.address))
  const minBalance = ethers.parseUnits(config.min_neon_balance[network.name], 18)
  if(
    deployerBalance < minBalance &&
    parseInt(ethers.formatUnits((minBalance - deployerBalance).toString(), 18)) > 0
  ) {
    await airdropNEON(deployer.address, parseInt(ethers.formatUnits((minBalance - deployerBalance).toString(), 18)))
  }

  const tokensToDeploy = config.tokens[network.name]
  const deployedTokenAddresses = await asyncLoop(
    tokensToDeploy,
    async (tokensToDeploy, index, deployedTokenAddresses) => {
      if (!config[tokensToDeploy[index]["key"]][network.name]) {
        console.log("\nDeploying " + tokensToDeploy[index]["name"] + " to " + network.name + "...")
        const tx = await erc20ForSPLFactory.createErc20ForSplMintable(
          tokensToDeploy[index]["name"],
          tokensToDeploy[index]["symbol"],
          tokensToDeploy[index]["decimals"],
          deployer.address
        )
        await tx.wait(1) // Wait for 1 confirmation
        const tokensCount = await erc20ForSPLFactory.allErc20ForSplLength()
        const tokenAddress = await erc20ForSPLFactory.allErc20ForSpl(tokensCount - BigInt(1))
        console.log("\n" + tokensToDeploy[index]["name"] + " deployed to: " + tokenAddress)
        deployedTokenAddresses.push(tokenAddress)
      } else {
        const tokenAddress = config[tokensToDeploy[index]["key"]][network.name]
        console.log("\n" + tokensToDeploy[index]["name"] + " already deployed to: " + tokenAddress)
        deployedTokenAddresses.push(tokenAddress)
      }
      return deployedTokenAddresses
    },
    0,
    []
  )

  return { deployer, deployedTokenAddresses }
}

module.exports = {
  asyncLoop,
  airdropNEON,
  deployERC20ForSPLFactory,
  deployERC20ForSPLMintableTokens
}

const { run, network } = require('hardhat');
const config = require('./config');
const { deployERC20ForSPLFactory, deployERC20ForSPLMintableTokens } = require('./utils');

async function main() {
  await run('compile');
  if (!config.stableswap_factory[network.name]) {
    throw new Error('Missing stableswap_factory address in config.js file');
  }

  if (config.tokens[network.name].length < 2) {
    throw new Error('Invalid tokens list length config.js file, length should be 2 or more');
  }

  // Deploy ERC20ForSPL factory if needed
  const { deployer, erc20ForSPLFactory } = await deployERC20ForSPLFactory();

  // Deploy ERC20ForSPLMintable tokens if needed
  const { deployedTokenAddresses } = await deployERC20ForSPLMintableTokens(erc20ForSPLFactory);

  console.log(deployer, deployedTokenAddresses);
}

main()
  .then(() => process.exit(0))
  .catch(error => {
    console.error(error);
    process.exit(1);
  });

const { network, run } = require("hardhat")
const { deployERC20ForSPLFactory, deployERC20ForSPLMintableTokens } = require("./utils")
const config = require("./config");

async function main() {
  await run("compile")

  if (!config.stableswap_factory[network.name]) {
    throw new Error("Missing stableswap_factory address in config.js file")
  }

  console.log("\n\u{231B}", "\x1b[33m Deploying \x1b[36mERC20ForSPL\x1b[33m tokens and creating a new \x1b[36mCurve stableswap\x1b[33m pool\x1b[0m")

  console.log("\nNetwork name: " + network.name)

  // Deploy ERC20ForSPL factory if needed
  const { erc20ForSPLFactory } = await deployERC20ForSPLFactory()

  // Deploy ERC20ForSPLMintable tokens if needed
  const { deployedTokenAddresses } = await deployERC20ForSPLMintableTokens(erc20ForSPLFactory)

  //  Create Curve stableswap pool
  const curveStableswapFactory = await ethers.getContractAt("IStableswapFactory", config.stableswap_factory[network.name]);
  const poolsCountBefore = await curveStableswapFactory.pool_count();

  const tx = await curveStableswapFactory.deploy_plain_pool(
    config.stableSwapPlainPoolPresets[network.name].name,
    config.stableSwapPlainPoolPresets[network.name].symbol,
    deployedTokenAddresses,
    config.stableSwapPlainPoolPresets[network.name].A,
    config.stableSwapPlainPoolPresets[network.name].fee,
    config.stableSwapPlainPoolPresets[network.name].offpeg_fee_multiplier,
    config.stableSwapPlainPoolPresets[network.name].ma_exp_time,
    config.stableSwapPlainPoolPresets[network.name].implementation_idx,
    config.stableSwapPlainPoolPresets[network.name].asset_types,
    config.stableSwapPlainPoolPresets[network.name].method_ids,
    config.stableSwapPlainPoolPresets[network.name].oracles
  )
  await tx.wait(1)

  // Check that pool was created successfully
  const poolsCountAfter = await curveStableswapFactory.pool_count();
  if(poolsCountBefore >= poolsCountAfter) {
    throw("Error: pool not created")
  } else {
    // Get pool's LP address and assets
    const poolAddress = await curveStableswapFactory.pool_list(poolsCountAfter - BigInt(1));
    const poolCoins = await curveStableswapFactory.get_coins(poolAddress);

    console.log("\n\u{1F680}", "\x1b[33m New \x1b[36mCurve stableswap\x1b[33m pool created!\x1b[0m")
    console.log("\nLP token address: " + poolAddress)
    console.log("\nPool assets: " + poolCoins)

    console.log("\n\u{2705} \x1b[32mSuccess!\x1b[0m\n")
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })

const { network, run, ethers } = require('hardhat');
const { asyncLoop, deployERC20ForSPLFactory, deployERC20ForSPLMintableTokens } = require('./utils');
const config = require('./config');

async function main() {
  await run('compile');

  if (!config.stableswap_factory[network.name]) {
    throw new Error('Missing stableswap_factory address in config.js file');
  }

  if (config.tokens[network.name].length > 3 || config.tokens[network.name].length < 2) {
    throw new Error('Invalid tokens list length config.js file, length should be 2 or 3');
  }

  console.log('\n\u{231B}', '\x1b[33m Deploying \x1b[36mERC20ForSPL\x1b[33m tokens and creating a new \x1b[36mCurve stableswap\x1b[33m pool\x1b[0m');

  console.log('\nNetwork name: ' + network.name);

  // Deploy ERC20ForSPL factory if needed
  const { deployer, erc20ForSPLFactory } = await deployERC20ForSPLFactory();

  // Deploy ERC20ForSPLMintable tokens if needed
  const { deployedTokenAddresses } = await deployERC20ForSPLMintableTokens(erc20ForSPLFactory);

  //  Create Curve stableswap pool
  const curveStableswapFactory = await ethers.getContractAt('ICurveStableswapFactory', config.stableswap_factory[network.name]);
  const poolsCountBefore = await curveStableswapFactory.pool_count();

  const asset_types = [];
  const method_ids = [];
  const oracles = [];
  config.tokens[network.name].forEach((token) => {
    asset_types.push(0); // asset type for pool (see stableswap pool implementation, 0 => standard ERC20 token with no additional features)
    method_ids.push(Buffer.from('00000000', 'hex')); // first four bytes of the Keccak-256 hash of the rate oracle function signature
    oracles.push('0x0000000000000000000000000000000000000000'); // rate oracle address
  });
  let tx = await curveStableswapFactory.deploy_plain_pool(
    config.stableSwapPlainPoolPresets[network.name].name,
    config.stableSwapPlainPoolPresets[network.name].symbol,
    deployedTokenAddresses,
    config.stableSwapPlainPoolPresets[network.name].A,
    config.stableSwapPlainPoolPresets[network.name].fee,
    config.stableSwapPlainPoolPresets[network.name].offpeg_fee_multiplier,
    config.stableSwapPlainPoolPresets[network.name].ma_exp_time,
    config.stableSwapPlainPoolPresets[network.name].implementation_idx,
    asset_types,
    method_ids,
    oracles
  );
  await tx.wait(1);

  // Check that pool was created successfully
  const poolsCountAfter = await curveStableswapFactory.pool_count();
  if (poolsCountBefore >= poolsCountAfter) {
    throw ('Error: pool not created');
  } else {
    // Get pool's LP address and assets
    const poolAddress = await curveStableswapFactory.pool_list(poolsCountAfter - BigInt(1));
    const poolCoins = await curveStableswapFactory.get_coins(poolAddress);

    // Fetch pool coins' names
    const erc20ForSPLMintableContractFactory = await ethers.getContractFactory('ERC20ForSplMintable');
    const poolCoinsNames = await asyncLoop(
      poolCoins,
      async (poolCoins, index, poolCoinsNames) => {
        const erc20ForSPLMintable = erc20ForSPLMintableContractFactory.attach(poolCoins[index]);
        const coinName = await erc20ForSPLMintable.name();
        poolCoinsNames.push(index === 0 ? coinName : ' ' + coinName);
        return poolCoinsNames;
      },
      0,
      []
    );

    console.log('\n\u{1F680}', '\x1b[33m New \x1b[36mCurve stableswap\x1b[33m pool created!\x1b[0m');
    console.log('\nLP token: ' + config.stableSwapPlainPoolPresets[network.name]['name'] +
      '(' +
      config.stableSwapPlainPoolPresets[network.name]['symbol'] +
      ') deployed at ' +
      poolAddress
    );
    console.log('\nPool assets: ' + poolCoinsNames);

    console.log('\n\u{1F4A7}', '\x1b[33m Providing \x1b[36minitial liquidity\x1b[33m to new \x1b[36mCurve stableswap\x1b[33m pool\x1b[0m');

    await asyncLoop(
      deployedTokenAddresses,
      async (deployedTokenAddresses, index) => {
        const erc20ForSPLMintable = erc20ForSPLMintableContractFactory.attach(deployedTokenAddresses[index]);

        const deployerBalanceBefore = await erc20ForSPLMintable.balanceOf(deployer.address);
        let tx = await erc20ForSPLMintable.mint(
          deployer.address,
          ethers.parseUnits(config.tokens[network.name][index]['supply'].toString(), config.tokens[network.name][index]['decimals'])
        );
        await tx.wait(1);

        const deployerBalanceAfter = await erc20ForSPLMintable.balanceOf(deployer.address);
        console.log('\nMinted ' + ethers.formatUnits((deployerBalanceAfter - deployerBalanceBefore), config.tokens[network.name][index]['decimals']) + ' ' + config.tokens[network.name][index]['name'] + ' to ' + deployer.address);

        tx = await erc20ForSPLMintable.approve(
          poolAddress,
          ethers.parseUnits(config.tokens[network.name][index]['initial_liquidity'].toString(), config.tokens[network.name][index]['decimals'])
        );
        await tx.wait(1);

        const poolAllowanceAfter = await erc20ForSPLMintable.allowance(deployer.address, poolAddress);
        console.log('\nApproved Curve stableswap pool to spend ' + ethers.formatUnits(poolAllowanceAfter, config.tokens[network.name][index]['decimals']) + ' ' + config.tokens[network.name][index]['name'] + ' on behalf of ' + deployer.address);
      },
      0,
      []
    );

    //  Provide initial liquidity to Curve stableswap pool
    const curveStableswapPool = await ethers.getContractAt('ICurveStableswap', poolAddress);
    const curveStableswapPoolLPToken = await ethers.getContractAt('IERC20', poolAddress);

    const poolBalancesBefore = await asyncLoop(
      deployedTokenAddresses,
      async (deployedTokenAddresses, index, poolBalancesBefore) => {
        const erc20ForSPLMintable = erc20ForSPLMintableContractFactory.attach(deployedTokenAddresses[index]);
        const poolBalance = await erc20ForSPLMintable.balanceOf(poolAddress);
        poolBalancesBefore.push(poolBalance);
        return poolBalancesBefore;
      },
      0,
      []
    );
    const deployerBalanceBefore = await curveStableswapPoolLPToken.balanceOf(deployer.address);

    const initialLiquidityAmounts = [];
    config.tokens[network.name].forEach((token) => {
      initialLiquidityAmounts.push(ethers.parseUnits(token['initial_liquidity'].toString(), token['decimals']));
    });

    tx = await curveStableswapPool.add_liquidity(
      initialLiquidityAmounts,
      0,
      deployer.address
    );
    await tx.wait(1);

    const poolBalancesAfter = await asyncLoop(
      deployedTokenAddresses,
      async (deployedTokenAddresses, index, poolBalancesBefore) => {
        const erc20ForSPLMintable = erc20ForSPLMintableContractFactory.attach(deployedTokenAddresses[index]);
        const poolBalance = await erc20ForSPLMintable.balanceOf(poolAddress);
        poolBalancesBefore.push(poolBalance);
        return poolBalancesBefore;
      },
      0,
      []
    );
    const deployerBalanceAfter = await curveStableswapPoolLPToken.balanceOf(deployer.address);
    const poolLPTokenDecimals = await curveStableswapPoolLPToken.decimals();

    let providedLiquidityString = '';
    for (let i = 0; i < poolBalancesAfter.length; i++) {
      providedLiquidityString +=
        ((i === poolBalancesAfter.length - 1) ? ' and ' : ' ') +
        ethers.formatUnits((poolBalancesAfter[i] - poolBalancesBefore[i]), config.tokens[network.name][i]['decimals']) +
        ' ' +
        config.tokens[network.name][i]['name'] +
        ((i < poolBalancesAfter.length - 2) ? ',' : '');
    }

    console.log('\n\x1b[33mProvided' + providedLiquidityString + ' to \x1b[36mCurve stableswap\x1b[33m pool as initial liquidity\x1b[0m');
    console.log('\nMinted ' + ethers.formatUnits((deployerBalanceAfter - deployerBalanceBefore), poolLPTokenDecimals) + ' ' + config.stableSwapPlainPoolPresets[network.name]['symbol'] + ' LP token to ' + deployer.address);

    console.log('\n\u{2705} \x1b[32mSuccess!\x1b[0m\n');
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

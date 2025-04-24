const { network, run, ethers } = require('hardhat');
const { asyncLoop, airdropNEON } = require('./utils');
const config = require('./config');

async function main(stableSwapPoolAddress = null) {
  await run('compile');

  if (!config.stableswap_factory[network.name]) {
    throw new Error('Missing stableswap_factory address in config.js file');
  }

  if (!stableSwapPoolAddress && !config.stableswap_pool[network.name]) {
    throw new Error('Missing stableswap_pool address in config.js file');
  }

  const poolAddress = stableSwapPoolAddress ? stableSwapPoolAddress : config.stableswap_pool[network.name];

  console.log('\n\u{231B}', '\x1b[33m Providing liquidity to \x1b[36mCurve stableswap\x1b[33m pool ' + poolAddress + '\x1b[0m');

  console.log('\nNetwork name: ' + network.name);

  const deployer = (await ethers.getSigners())[0];
  const user = (await ethers.getSigners())[2];
  let userBalance = BigInt(await ethers.provider.getBalance(user.address));
  const minBalance = ethers.parseUnits(config.min_neon_balance[network.name], 18);
  if (
    userBalance < minBalance &&
    parseInt(ethers.formatUnits((minBalance - userBalance).toString(), 18)) > 0
  ) {
    await airdropNEON(user.address, parseInt(ethers.formatUnits((minBalance - userBalance).toString(), 18)));
  }

  const curveStableswapFactory = await ethers.getContractAt('ICurveStableswapFactory', config.stableswap_factory[network.name]);
  const curveStableswapPool = await ethers.getContractAt('ICurveStableswap', poolAddress);

  const erc20ForSPLMintableContractFactory = await ethers.getContractFactory('ERC20ForSplMintable');
  const poolCoins = await curveStableswapFactory.get_coins(poolAddress);

  // Transfer tokens to user
  const userBalancesBefore = await asyncLoop(
    poolCoins,
    async (poolCoins, index, userBalancesBefore) => {
      const erc20ForSPLMintable = erc20ForSPLMintableContractFactory.attach(poolCoins[index]);
      const userBalance = await erc20ForSPLMintable.balanceOf(user.address);
      userBalancesBefore.push(userBalance);
      return userBalancesBefore;
    },
    0,
    []
  );
  const userBalancesAfter = await asyncLoop(
    poolCoins,
    async (poolCoins, index, userBalancesAfter) => {
      const erc20ForSPLMintable = erc20ForSPLMintableContractFactory.attach(poolCoins[index]);
      const additionalLiquidity = ethers.parseUnits(config.tokens[network.name][index]['additional_liquidity'].toString(), config.tokens[network.name][index]['decimals']);
      const tx = await erc20ForSPLMintable.connect(deployer).mint(
        user.address,
        additionalLiquidity
      );
      await tx.wait(1);
      const userBalance = await erc20ForSPLMintable.balanceOf(user.address);
      userBalancesAfter.push(userBalance);
      return userBalancesAfter;
    },
    0,
    []
  );

  let userBalancesString = '';
  for (let i = 0; i < userBalancesAfter.length; i++) {
    userBalancesString +=
      ((i === userBalancesAfter.length - 1) ? ' and ' : ' ') +
      ethers.formatUnits((userBalancesAfter[i] - userBalancesBefore[i]), config.tokens[network.name][i]['decimals']) +
      ' ' +
      config.tokens[network.name][i]['name'] +
      ((i < userBalancesAfter.length - 2) ? ',' : '');
  }

  console.log('\nMinted' + userBalancesString + ' to ' + user.address);

  // Approve pool before providing liquidity
  await asyncLoop(
    poolCoins,
    async (poolCoins, index) => {
      const erc20ForSPLMintable = erc20ForSPLMintableContractFactory.attach(poolCoins[index]);
      const tx = await erc20ForSPLMintable.connect(user).approve(
        poolAddress,
        ethers.parseUnits(config.tokens[network.name][index]['additional_liquidity'].toString(), config.tokens[network.name][index]['decimals'])
      );
      await tx.wait(1);

      const poolAllowanceAfter = await erc20ForSPLMintable.allowance(user.address, poolAddress);

      console.log('\nApproved Curve stableswap pool to spend ' + ethers.formatUnits(poolAllowanceAfter, config.tokens[network.name][index]['decimals']) + ' ' + config.tokens[network.name][index]['name'] + ' on behalf of ' + user.address);
    },
    0,
    []
  );

  //  Provide liquidity to Curve stableswap pool
  const curveStableswapPoolLPToken = await ethers.getContractAt('IERC20', poolAddress);

  const poolBalancesBefore = await asyncLoop(
    poolCoins,
    async (poolCoins, index, poolBalancesBefore) => {
      const erc20ForSPLMintable = erc20ForSPLMintableContractFactory.attach(poolCoins[index]);
      const poolBalance = await erc20ForSPLMintable.balanceOf(poolAddress);
      poolBalancesBefore.push(poolBalance);
      return poolBalancesBefore;
    },
    0,
    []
  );
  const userBalanceBefore = await curveStableswapPoolLPToken.balanceOf(user.address);

  const providedLiquidityAmounts = [];
  config.tokens[network.name].forEach((token) => {
    providedLiquidityAmounts.push(ethers.parseUnits(token['additional_liquidity'].toString(), token['decimals']));
  });

  const expectedLPTokenAmount = await curveStableswapPool.calc_token_amount(providedLiquidityAmounts, true);
  const poolLPTokenDecimals = await curveStableswapPoolLPToken.decimals();

  console.log('\nExpecting to receive ' + ethers.formatUnits(expectedLPTokenAmount, poolLPTokenDecimals) + ' ' + config.stableSwapPlainPoolPresets[network.name]['symbol'] + ' LP token for provided liquidity');

  const tx = await curveStableswapPool.connect(user).add_liquidity(
    providedLiquidityAmounts,
    0,
    user.address
  );
  await tx.wait(1);

  const poolBalancesAfter = await asyncLoop(
    poolCoins,
    async (poolCoins, index, poolBalancesBefore) => {
      const erc20ForSPLMintable = erc20ForSPLMintableContractFactory.attach(poolCoins[index]);
      const poolBalance = await erc20ForSPLMintable.balanceOf(poolAddress);
      poolBalancesBefore.push(poolBalance);
      return poolBalancesBefore;
    },
    0,
    []
  );
  const userBalanceAfter = await curveStableswapPoolLPToken.balanceOf(user.address);

  let providedLiquidityString = '';
  for (let i = 0; i < poolBalancesAfter.length; i++) {
    providedLiquidityString +=
      ((i === poolBalancesAfter.length - 1) ? ' and ' : ' ') +
      ethers.formatUnits((poolBalancesAfter[i] - poolBalancesBefore[i]), config.tokens[network.name][i]['decimals']) +
      ' ' +
      config.tokens[network.name][i]['name'] +
      ((i < poolBalancesAfter.length - 2) ? ',' : '');
  }

  console.log('\n\u{1F4A7}', '\x1b[33mProvided' + providedLiquidityString + ' to \x1b[36mCurve stableswap\x1b[33m pool as additional liquidity\x1b[0m');
  console.log('\nMinted ' + ethers.formatUnits((userBalanceAfter - userBalanceBefore), poolLPTokenDecimals) + ' ' + config.stableSwapPlainPoolPresets[network.name]['symbol'] + ' LP token to ' + user.address);

  console.log('\n\u{2705} \x1b[32mSuccess!\x1b[0m\n');
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

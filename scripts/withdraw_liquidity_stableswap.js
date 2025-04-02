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

  console.log('\n\u{231B}', '\x1b[33m Withdrawing liquidity from \x1b[36mCurve stableswap\x1b[33m pool ' + poolAddress + '\x1b[0m');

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
  const curveStableswapPoolLPToken = await ethers.getContractAt('IERC20', poolAddress);

  // Check user's LP token balance before withdrawing liquidity
  let userLPTokenBalanceBefore = await curveStableswapPoolLPToken.balanceOf(user.address);

  if (userLPTokenBalanceBefore === BigInt(0)) {
    throw ('Error: zero LP token balance');
  } else {
    const poolCoins = await curveStableswapFactory.get_coins(poolAddress);
    const poolLPTokenDecimals = await curveStableswapPoolLPToken.decimals();

    // Check user's token balances before withdrawing liquidity
    const erc20ForSPLMintableContractFactory = await ethers.getContractFactory('ERC20ForSplMintable');
    let userBalancesBefore = await asyncLoop(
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

    // Withdraw liquidity using the remove_liquidity function
    const burnAmount = userLPTokenBalanceBefore / BigInt(3);
    let minAmounts = [];
    config.tokens[network.name].forEach(() => {
      minAmounts.push(0);
    });
    let tx = await curveStableswapPool.connect(user).remove_liquidity(
      burnAmount, // burn_amount
      minAmounts, // min_amounts
      user.address, // recipient
      false // claim_admin_fees
    );
    await tx.wait(1);

    // Check user's token balances after withdrawing liquidity
    let userBalancesAfter = await asyncLoop(
      poolCoins,
      async (poolCoins, index, userBalancesAfter) => {
        const erc20ForSPLMintable = erc20ForSPLMintableContractFactory.attach(poolCoins[index]);
        const userBalance = await erc20ForSPLMintable.balanceOf(user.address);
        userBalancesAfter.push(userBalance);
        return userBalancesAfter;
      },
      0,
      []
    );

    // Check user's LP token balance after withdrawing liquidity
    let userLPTokenBalanceAfter = await curveStableswapPoolLPToken.balanceOf(user.address);

    let userBalancesString = '';
    for (let i = 0; i < userBalancesAfter.length; i++) {
      userBalancesString +=
        ((i === userBalancesAfter.length - 1) ? ' and ' : ' ') +
        ethers.formatUnits((userBalancesAfter[i] - userBalancesBefore[i]), config.tokens[network.name][i]['decimals']) +
        ' ' +
        config.tokens[network.name][i]['name'] +
        ((i < userBalancesAfter.length - 2) ? ',' : '');
    }

    console.log('\n\u{1F525}', '\x1b[33mWithdrew' + userBalancesString + ' from \x1b[36mCurve stableswap\x1b[33m pool using the \x1b[36mremove_liquidity\x1b[33m function\x1b[0m');

    console.log('\nBurned ' + ethers.formatUnits((userLPTokenBalanceBefore - userLPTokenBalanceAfter), poolLPTokenDecimals) + ' ' + config.stableSwapPlainPoolPresets[network.name]['symbol'] + ' LP token from ' + user.address);

    // Withdraw liquidity using the remove_liquidity_imbalance function
    userLPTokenBalanceBefore = userLPTokenBalanceAfter;
    userBalancesBefore = userBalancesAfter;
    let amounts = [];
    config.tokens[network.name].forEach((token) => {
      amounts.push(ethers.parseUnits(token['remove_liquidity_imbalance'].toString(), token['decimals']));
    });
    tx = await curveStableswapPool.connect(user).remove_liquidity_imbalance(
      amounts, // amounts
      userLPTokenBalanceBefore / BigInt(2), // max_burn_amount
      user.address // recipient
    );
    await tx.wait(1);

    // Check user's token balances after withdrawing liquidity
    userBalancesAfter = await asyncLoop(
      poolCoins,
      async (poolCoins, index, userBalancesAfter) => {
        const erc20ForSPLMintable = erc20ForSPLMintableContractFactory.attach(poolCoins[index]);
        const userBalance = await erc20ForSPLMintable.balanceOf(user.address);
        userBalancesAfter.push(userBalance);
        return userBalancesAfter;
      },
      0,
      []
    );

    // Check user's LP token balance after withdrawing liquidity
    userLPTokenBalanceAfter = await curveStableswapPoolLPToken.balanceOf(user.address);

    userBalancesString = '';
    for (let i = 0; i < userBalancesAfter.length; i++) {
      userBalancesString +=
        ((i === userBalancesAfter.length - 1) ? ' and ' : ' ') +
        ethers.formatUnits((userBalancesAfter[i] - userBalancesBefore[i]), config.tokens[network.name][i]['decimals']) +
        ' ' +
        config.tokens[network.name][i]['name'] +
        ((i < userBalancesAfter.length - 2) ? ',' : '');
    }

    console.log('\n\u{1F525}', '\x1b[33mWithdrew' + userBalancesString + ' from \x1b[36mCurve stableswap\x1b[33m pool using the \x1b[36mremove_liquidity_imbalance\x1b[33m function\x1b[0m');

    console.log('\nBurned ' + ethers.formatUnits((userLPTokenBalanceBefore - userLPTokenBalanceAfter), poolLPTokenDecimals) + ' ' + config.stableSwapPlainPoolPresets[network.name]['symbol'] + ' LP token from ' + user.address);

    // Withdraw liquidity using the remove_liquidity_one_coin function
    userLPTokenBalanceBefore = userLPTokenBalanceAfter;
    userBalancesBefore = userBalancesAfter;
    let coinIndex = config.tokens[network.name].length - 1;
    tx = await curveStableswapPool.connect(user).remove_liquidity_one_coin(
      userLPTokenBalanceBefore, // burn_amount
      coinIndex,
      0, // min_received
      user.address // recipient
    );
    await tx.wait(1);

    // Check user's token balances after withdrawing liquidity
    userBalancesAfter = await asyncLoop(
      poolCoins,
      async (poolCoins, index, userBalancesAfter) => {
        const erc20ForSPLMintable = erc20ForSPLMintableContractFactory.attach(poolCoins[index]);
        const userBalance = await erc20ForSPLMintable.balanceOf(user.address);
        userBalancesAfter.push(userBalance);
        return userBalancesAfter;
      },
      0,
      []
    );

    // Check user's LP token balance after withdrawing liquidity
    userLPTokenBalanceAfter = await curveStableswapPoolLPToken.balanceOf(user.address);

    userBalancesString = '';
    for (let i = 0; i < userBalancesAfter.length; i++) {
      userBalancesString +=
        ((i === userBalancesAfter.length - 1) ? ' and ' : ' ') +
        ethers.formatUnits((userBalancesAfter[i] - userBalancesBefore[i]), config.tokens[network.name][i]['decimals']) +
        ' ' +
        config.tokens[network.name][i]['name'] +
        ((i < userBalancesAfter.length - 2) ? ',' : '');
    }

    console.log('\n\u{1F525}', '\x1b[33mWithdrew' + userBalancesString + ' from \x1b[36mCurve stableswap\x1b[33m pool using the \x1b[36mremove_liquidity_one_coin\x1b[33m function\x1b[0m');

    console.log('\nBurned ' + ethers.formatUnits((userLPTokenBalanceBefore - userLPTokenBalanceAfter), poolLPTokenDecimals) + ' ' + config.stableSwapPlainPoolPresets[network.name]['symbol'] + ' LP token from ' + user.address);

    console.log('\n\u{2705} \x1b[32mSuccess!\x1b[0m\n');
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

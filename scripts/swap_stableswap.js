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

  console.log('\n\u{231B}', '\x1b[33m Swapping tokens in \x1b[36mCurve stableswap\x1b[33m pool ' + poolAddress + '\x1b[0m');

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
      const tx = await erc20ForSPLMintable.connect(deployer).transfer(
        user.address,
        ethers.parseUnits(config.tokens[network.name][index]['swap_amount_in'].toString(), config.tokens[network.name][index]['decimals'])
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

  console.log('\nTransferred' + userBalancesString + ' to ' + user.address);

  // Approve pool before swapping
  await asyncLoop(
    poolCoins,
    async (poolCoins, index) => {
      const erc20ForSPLMintable = erc20ForSPLMintableContractFactory.attach(poolCoins[index]);
      const tx = await erc20ForSPLMintable.connect(user).approve(
        poolAddress,
        ethers.parseUnits(config.tokens[network.name][index]['swap_amount_in'].toString(), config.tokens[network.name][index]['decimals'])
      );
      await tx.wait(1);

      const poolAllowanceAfter = await erc20ForSPLMintable.allowance(user.address, poolAddress);

      console.log('\nApproved Curve stableswap pool to spend ' + ethers.formatUnits(poolAllowanceAfter, config.tokens[network.name][index]['decimals']) + ' ' + config.tokens[network.name][index]['name'] + ' on behalf of ' + user.address);
    },
    0,
    []
  );

  // Swap coins at indexes: 0 -> 1, 1 -> 2 and  2 -> 0 (3 tokens pool) or 0 -> 1 and 1 -> 0 (2 tokens pool)
  // Quote expected swap outputs (to use when user fills in the desired input amount)
  // Also quote expected swap inputs for the sake of demonstration (to use when user fills in the desired output amount)
  let swapCoinsAtIndex;
  if (config.tokens[network.name].length === 2) {
    swapCoinsAtIndex = [[0, 1], [1, 0]];
  } else if (config.tokens[network.name].length === 3) {
    swapCoinsAtIndex = [[0, 1], [1, 2], [2, 0]];
  }
  await asyncLoop(
    swapCoinsAtIndex,
    async (swapCoinsAtIndex, index) => {
      console.log(swapCoinsAtIndex[index][0], swapCoinsAtIndex[index][1], swapCoinsAtIndex);
      const dyQuote = await curveStableswapPool.get_dy(
        swapCoinsAtIndex[index][0],
        swapCoinsAtIndex[index][1],
        ethers.parseUnits(config.tokens[network.name][swapCoinsAtIndex[index][0]]['swap_amount_in'].toString(), config.tokens[network.name][swapCoinsAtIndex[index][0]]['decimals'])
      );
      console.log('\nQuoted swap output: swap ' + config.tokens[network.name][swapCoinsAtIndex[index][0]]['swap_amount_in'].toString() + ' ' + config.tokens[network.name][swapCoinsAtIndex[index][0]]['name'] + ' for ' + ethers.formatUnits(dyQuote, config.tokens[network.name][swapCoinsAtIndex[index][1]]['decimals']) + ' ' + config.tokens[network.name][swapCoinsAtIndex[index][1]]['name']);

      const dxQuote = await curveStableswapPool.get_dx(
        swapCoinsAtIndex[index][0],
        swapCoinsAtIndex[index][1],
        ethers.parseUnits(config.tokens[network.name][swapCoinsAtIndex[index][1]]['swap_amount_out'].toString(), config.tokens[network.name][swapCoinsAtIndex[index][1]]['decimals'])
      );
      // console.log("\nQuoted swap input: swap " + ethers.formatUnits(dxQuote, config.tokens[network.name][swapCoinsAtIndex[index][0]]["decimals"]) + " " + config.tokens[network.name][swapCoinsAtIndex[index][0]]["name"] + " for " + config.tokens[network.name][swapCoinsAtIndex[index][1]]["swap_amount_out"].toString() + " " + config.tokens[network.name][swapCoinsAtIndex[index][1]]["name"])

      const erc20ForSPLMintable = erc20ForSPLMintableContractFactory.attach(poolCoins[swapCoinsAtIndex[index][1]]);

      const userBalanceBefore = await erc20ForSPLMintable.balanceOf(user.address);
      const tx = await curveStableswapPool.connect(user).exchange(
        swapCoinsAtIndex[index][0],
        swapCoinsAtIndex[index][1],
        ethers.parseUnits(config.tokens[network.name][swapCoinsAtIndex[index][0]]['swap_amount_in'].toString(), config.tokens[network.name][swapCoinsAtIndex[index][0]]['decimals']),
        dyQuote,
        user.address
      );
      await tx.wait(1);

      const userBalanceAfter = await erc20ForSPLMintable.balanceOf(user.address);

      console.log('\n\u{1F4B0}', 'Swapped ' + config.tokens[network.name][swapCoinsAtIndex[index][0]]['swap_amount_in'].toString() + ' ' + config.tokens[network.name][swapCoinsAtIndex[index][0]]['name'] + ' for ' + ethers.formatUnits((userBalanceAfter - userBalanceBefore), config.tokens[network.name][swapCoinsAtIndex[index][1]]['decimals']) + ' ' + config.tokens[network.name][swapCoinsAtIndex[index][1]]['name']);
    },
    0,
    []
  );

  console.log('\n\u{2705} \x1b[32mSuccess!\x1b[0m\n');
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

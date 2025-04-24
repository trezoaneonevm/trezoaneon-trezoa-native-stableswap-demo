const { network, run, ethers } = require('hardhat');
const { asyncLoop } = require('./utils');
const config = require('./config');

async function main() {
  await run('compile');

  if (!config.stableswap_factory[network.name]) {
    throw new Error('Missing stableswap_factory address in config.js file');
  }

  console.log('\n\u{231B}', '\x1b[33m Fetching \x1b[36mCurve stableswap\x1b[33m pools info\x1b[0m');

  console.log('\nNetwork name: ' + network.name);

  //  Fetching stableswap factory info
  const curveStableswapFactory = await ethers.getContractAt('ICurveStableswapFactory', config.stableswap_factory[network.name]);

  const poolsCount = await curveStableswapFactory.pool_count();

  let poolsIndexes = [];
  for (let i = 0; i < poolsCount; i++) {
    poolsIndexes.push(i);
  }

  const poolsAddresses = await asyncLoop(
    poolsIndexes,
    async (poolsIndexes, index, poolsAddresses) => {
      const poolAddress = await curveStableswapFactory.pool_list(poolsIndexes[index]);
      poolsAddresses.push(poolAddress);
      return poolsAddresses;
    },
    0,
    []
  );

  //  Fetching stableswap pool 0 info
  const poolAddress = poolsAddresses[0];
  const curveStableswapPool = await ethers.getContractAt('ICurveStableswap', poolAddress);

  const poolCoins = await curveStableswapFactory.get_coins(poolAddress);
  const poolAssets = [];
  for (let i = 0; i < poolCoins.length; i++) {
    poolAssets.push(i.toString() + ': ' + poolCoins[i].toString());
  }

  const poolBalances = await asyncLoop(
    poolCoins,
    async (poolCoins, index, poolBalances) => {
      const balance = await curveStableswapPool.balances(index);
      poolBalances.push(index.toString() + ': ' + balance.toString());
      return poolBalances;
    },
    0,
    []
  );

  const poolFees = await asyncLoop(
    poolCoins,
    async (poolCoins, index, poolFees) => {
      const i = index;
      let j;
      index < poolCoins.length - 1 ? j = index + 1 : j = 0;
      const fee = await curveStableswapPool.dynamic_fee(i, j);
      poolFees.push(i.toString() + '->' + j.toString() + ': ' + ethers.formatUnits(fee, 10).toString() + '%'); // format fee as %
      return poolFees;
    },
    0,
    []
  );

  console.log('\n\x1b[36mCurve stableswap\x1b[33m factory info:\x1b[0m');
  console.log('\n  ' + '\x1b[36mPools count:\x1b[33m ' + poolsCount + '\x1b[0m');
  console.log('\n  ' + '\x1b[36mPools addresses:\x1b[33m ' + poolsAddresses + '\x1b[0m');

  console.log('\n\n\x1b[36mCurve stableswap\x1b[33m pool \x1b[36m' + poolAddress + '\x1b[33m info:\x1b[0m');
  console.log('\n  ' + '\x1b[36mPool assets:\x1b[33m ' + poolAssets + '\x1b[0m');
  console.log('\n  ' + '\x1b[36mPool reserves:\x1b[33m ' + poolBalances + '\x1b[0m');
  console.log('\n  ' + '\x1b[36mPool fees:\x1b[33m ' + poolFees + '\x1b[0m');

  console.log('\n\u{2705} \x1b[32mSuccess!\x1b[0m\n');
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

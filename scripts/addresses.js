const { run, ethers } = require('hardhat');
const { writeToFile, erc20ForSPLToken } = require('./utils');
const config = require('./config');

async function main(env = 'curvestand') {
  await run('compile');

  const result = {};
  const contracts = {
    stableSwapFactory: config.stableswap_factory[env],
    erc20ForSPLFactory: config.erc20forspl_factory[env],
    // stableSwapPool: config.stableswap_pool[env]
  };

  const tokens = [
    // await erc20ForSPLToken('token_a', env),
    // await erc20ForSPLToken('token_b', env),
    // await erc20ForSPLToken('token_c', env),
    await erc20ForSPLToken('w_sol', env),
    await erc20ForSPLToken('usdc', env),
    await erc20ForSPLToken('f_usdt', env),
    await erc20ForSPLToken('f_usdc', env),
    await erc20ForSPLToken('f_wsol', env),
  ];

  result.contracts = contracts;
  result.tokens = tokens;
  result.airdrop = tokens.map((token) => token.address_spl);

  const json = JSON.stringify(result, null, 2);
  writeToFile('addresses.json', json);
  writeToFile('addresses.ts', `export const addresses = ${json}`);
  writeToFile('addresses.js', `const addresses = ${json};\n\nmodule.exports = {addresses};`);
}

main(process.env.HARDHAT_NETWORK).then(() => process.exit(0))
  .catch(error => {
    console.error(error);
    process.exit(1);
  });

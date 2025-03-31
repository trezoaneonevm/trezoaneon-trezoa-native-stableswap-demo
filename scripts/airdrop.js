const { ethers } = require('hardhat');
const { airdropNEON } = require('./utils');
require('dotenv').config();

async function main() {
  const deployer = new ethers.Wallet(process.env.DEPLOYER_PRIVATE_KEY);
  const admin = new ethers.Wallet(process.env.ADMIN_PRIVATE_KEY);
  console.log((await ethers.provider.getBalance(deployer.address)));
  console.log((await ethers.provider.getBalance(admin.address)));
  await airdropNEON(deployer.address, 500);
  await airdropNEON(admin.address, 500);
}

main().then(() => process.exit(0)).catch((e) => {
  console.log(e);
  process.exit(1);
});

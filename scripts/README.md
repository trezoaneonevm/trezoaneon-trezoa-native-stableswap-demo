# Hardhat scripts

We provide a set of Hardhat scripts to demonstrate interactions with Curve protocol pools deployed on NeonEVM.

## Environment variables

Make sure to add a `.env` file to the root of the `scripts` directory containing the following:

```shell
DEPLOYER_PRIVATE_KEY=< your hex-encoded deployer EVM private key without 0x prefix >
ADMIN_PRIVATE_KEY=< your hex-encoded admin EVM private key without 0x prefix >
USER_PRIVATE_KEY=< your hex-encoded user EVM private key without 0x prefix >
NEON_EVM_NODE=< https://curve-stand.neontest.xyz/ or https://devnet.neonevm.org>
NEON_FAUCET= < https://curve-stand.neontest.xyz/request_neon (works only on curvestand network) >
```

## Configuration

The `config.js` file lets you configure how scripts will be run.

**IMPORTANT: this file must contain the address of an already deployed [CurveStableSwapFactory](https://github.com/curvefi/curve-core/blob/main/contracts/amm/stableswap/factory/factory_v_100.vy) 
contract (address should be added to the `stableswap_factory` field in `config.js`) for the scripts to run**

Contracts that already have an address in that file will not be deployed again.

It is also possible to customize deployed assets and pools presets.

## Scripts

- `create_stableswap_pool.js`: this script deploys `ERC20ForSPLMintable` tokens as specified in the 
`config.js` file and creates a new _Curve stableswap_ pool using the presets found in that same file.
Initial liquidity is also provided to the created pool by the deployer account as specified in the
`config.js` file. 
Make sure to add the address of an already deployed [CurveStableSwapFactory](https://github.com/curvefi/curve-core/blob/main/contracts/amm/stableswap/factory/factory_v_100.vy)
contract to the `stableswap_factory` field in `config.js` before running this script.
Run with:  `npx hardhat run ./create_stableswap_pool.js --network <curvestand or neondevnet>`

- `swap_stableswap.js`: this script swaps tokens in the _Curve stableswap_ pool as specified in the
`config.js` file after quoting expected input and output token amounts.
Make sure to add the address of the _Curve stableswap_ pool to the `stableswap_pool` field in 
`config.js` before running this script.
Run with:  `npx hardhat run ./swap_stableswap.js --network <curvestand or neondevnet>`

- `provide_liquidity_stableswap.js`: this script provides additional liquidity to the _Curve stableswap_ 
pool as specified in the `config.js` file.
Make sure to add the address of the _Curve stableswap_ pool to the `stableswap_pool` field in
`config.js` before running this script.
Run with:  `npx hardhat run ./provide_liquidity_stableswap.js --network <curvestand or neondevnet>`

- `withdraw_liquidity_stableswap.js`: this script withdraws liquidity from the _Curve stableswap_ pool using 
three different functions: `remove_liquidity`, `remove_liquidity_imbalance` and `remove_liquidity_one_coin`.
Make sure to add the address of the _Curve stableswap_ pool to the `stableswap_pool` field in `config.js` 
before running this script.
Run with:  `npx hardhat run ./withdraw_liquidity_stableswap.js --network <curvestand or neondevnet>`

- `stableswap_pool_info.js`: this script fetches information from the _Curve stableswap_ factory and  
_Curve stableswap_ pools: deployed pools **count** and **addresses**, pool's **assets**, **reserves** and 
**fees**.
Make sure to add the address of an already deployed [CurveStableSwapFactory](https://github.com/curvefi/curve-core/blob/main/contracts/amm/stableswap/factory/factory_v_100.vy) 
contract  to the `stableswap_factory` field in `config.js` before running this script.
Run with:  `npx hardhat run ./stableswap_pool_info.js --network <curvestand or neondevnet>`

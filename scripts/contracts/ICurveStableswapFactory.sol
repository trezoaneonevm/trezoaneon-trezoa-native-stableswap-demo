// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

interface ICurveStableswapFactory {
  struct PoolArray {
    address base_pool;
    address implementation;
    address liquidity_gauge;
    address[] coins;
    uint256[] decimals;
    uint256 n_coins;
    uint8[] asset_types;
  }

  function pool_list(uint pool_index) external view returns(address); // master list of pools
  function pool_count() external view returns(uint256); // actual length of pool_list
  function get_coins(address)  external view returns(address[] memory); // pool assets

  function deploy_plain_pool(
    string memory name,
    string memory symbol,
    address[] memory coins,
    uint256 A,
    uint256 fee,
    uint256 offpeg_fee_multiplier,
    uint256 ma_exp_time,
    uint256 implementation_idx,
    uint8[] memory asset_types,
    bytes4[] memory method_ids,
    address[] memory oracles
  ) external returns (address pool);
}

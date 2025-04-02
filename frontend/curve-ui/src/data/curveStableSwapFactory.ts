export const curveStableSwapFactoryAbi = [{
  'type': 'function',
  'name': 'deploy_plain_pool',
  'constant': false,
  'payable': false,
  'inputs': [
    { 'type': 'string', 'name': 'name' },
    { 'type': 'string', 'name': 'symbol' },
    { 'type': 'address[]', 'name': 'coins' },
    { 'type': 'uint256', 'name': 'A' },
    { 'type': 'uint256', 'name': 'fee' },
    { 'type': 'uint256', 'name': 'offpeg_fee_multiplier' },
    { 'type': 'uint256', 'name': 'ma_exp_time' },
    { 'type': 'uint256', 'name': 'implementation_idx' },
    { 'type': 'uint8[]', 'name': 'asset_types' },
    { 'type': 'bytes4[]', 'name': 'method_ids' },
    { 'type': 'address[]', 'name': 'oracles' }],
  'outputs': [{ 'type': 'address', 'name': 'pool' }]
}, {
  'type': 'function',
  'name': 'get_coins',
  'constant': true,
  'stateMutability': 'view',
  'payable': false,
  'inputs': [{ 'type': 'address', 'name': '' }],
  'outputs': [{ 'type': 'address[]', 'name': '' }]
}, {
  'type': 'function',
  'name': 'pool_count',
  'constant': true,
  'stateMutability': 'view',
  'payable': false,
  'inputs': [],
  'outputs': [{ 'type': 'uint256', 'name': '' }]
}, {
  'type': 'function',
  'name': 'pool_list',
  'constant': true,
  'stateMutability': 'view',
  'payable': false,
  'inputs': [{ 'type': 'uint256', 'name': 'pool_index' }],
  'outputs': [{ 'type': 'address', 'name': '' }]
}];

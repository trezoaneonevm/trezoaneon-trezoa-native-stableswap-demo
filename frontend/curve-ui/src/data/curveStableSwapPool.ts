export const curveStableSwapPoolAbi = [{
  'type': 'function',
  'name': 'add_liquidity',
  'constant': false,
  'payable': false,
  'inputs': [
    { 'type': 'uint256[]', 'name': 'amounts' },
    { 'type': 'uint256', 'name': 'min_mint_amount' },
    { 'type': 'address', 'name': 'recipient' }],
  'outputs': [{ 'type': 'uint256', 'name': 'mint_amount' }]
}, {
  'type': 'function',
  'name': 'balances',
  'constant': true,
  'stateMutability': 'view',
  'payable': false,
  'inputs': [{ 'type': 'uint256', 'name': 'i' }],
  'outputs': [{ 'type': 'uint256', 'name': 'balance' }]
}, {
  'type': 'function',
  'name': 'calc_token_amount',
  'constant': true,
  'stateMutability': 'view',
  'payable': false,
  'inputs': [
    { 'type': 'uint256[]', 'name': 'amounts' },
    { 'type': 'bool', 'name': 'is_deposit' }],
  'outputs': [{ 'type': 'uint256', 'name': 'mint_amount' }]
}, {
  'type': 'function',
  'name': 'calc_withdraw_one_coin',
  'constant': true,
  'stateMutability': 'view',
  'payable': false,
  'inputs': [
    { 'type': 'uint256', 'name': 'burn_amount' },
    { 'type': 'int128', 'name': 'i' }],
  'outputs': [{ 'type': 'uint256', 'name': 'amount' }]
}, {
  'type': 'function',
  'name': 'dynamic_fee',
  'constant': true,
  'stateMutability': 'view',
  'payable': false,
  'inputs': [
    { 'type': 'int128', 'name': 'i' },
    { 'type': 'int128', 'name': 'j' }],
  'outputs': [{ 'type': 'uint256', 'name': 'fee' }]
}, {
  'type': 'function',
  'name': 'exchange',
  'constant': false,
  'payable': false,
  'inputs': [
    { 'type': 'int128', 'name': 'i' },
    { 'type': 'int128', 'name': 'j' },
    { 'type': 'uint256', 'name': 'dx' },
    { 'type': 'uint256', 'name': 'min_dy' },
    { 'type': 'address', 'name': 'recipient' }],
  'outputs': [{ 'type': 'uint256', 'name': 'dy' }]
}, {
  'type': 'function',
  'name': 'get_dx',
  'constant': true,
  'stateMutability': 'view',
  'payable': false,
  'inputs': [
    { 'type': 'int128', 'name': 'i' },
    { 'type': 'int128', 'name': 'j' },
    { 'type': 'uint256', 'name': 'dy' }],
  'outputs': [{ 'type': 'uint256', 'name': 'dx' }]
}, {
  'type': 'function',
  'name': 'get_dy',
  'constant': true,
  'stateMutability': 'view',
  'payable': false,
  'inputs': [
    { 'type': 'int128', 'name': 'i' },
    { 'type': 'int128', 'name': 'j' },
    { 'type': 'uint256', 'name': 'dx' }],
  'outputs': [{ 'type': 'uint256', 'name': 'dy' }]
}, {
  'type': 'function',
  'name': 'remove_liquidity',
  'constant': false,
  'payable': false,
  'inputs': [
    { 'type': 'uint256', 'name': 'burn_amount' },
    { 'type': 'uint256[]', 'name': 'min_amounts' },
    { 'type': 'address', 'name': 'recipient' },
    { 'type': 'bool', 'name': 'claim_admin_fees' }],
  'outputs': [{ 'type': 'uint256[]', 'name': 'amounts' }]
}, {
  'type': 'function',
  'name': 'remove_liquidity_imbalance',
  'constant': false,
  'payable': false,
  'inputs': [
    { 'type': 'uint256[]', 'name': 'amounts' },
    { 'type': 'uint256', 'name': 'max_burn_amount' },
    { 'type': 'address', 'name': 'recipient' }],
  'outputs': [{ 'type': 'uint256', 'name': 'burn_amount' }]
}, {
  'type': 'function',
  'name': 'remove_liquidity_one_coin',
  'constant': false,
  'payable': false,
  'inputs': [
    { 'type': 'uint256', 'name': 'burn_amount' },
    { 'type': 'int128', 'name': 'i' },
    { 'type': 'uint256', 'name': 'min_received' },
    { 'type': 'address', 'name': 'recipient' }],
  'outputs': [{ 'type': 'uint256', 'name': 'amount' }]
}];

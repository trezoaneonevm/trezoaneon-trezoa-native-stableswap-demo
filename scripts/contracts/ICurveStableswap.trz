// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

interface ICurveStableswap {

  /// @notice Get the current balance of a coin within the
  /// pool, less the accrued admin fees
  /// @param i Index value for the coin to query balance of
  /// @return balance Token balance
  function balances(uint256 i) external view returns(uint256 balance);

  /// @notice Calculate the current input dx given output dy
  /// @dev Index values can be found via the `coins` public getter method
  /// @param i Index value for the coin to send
  /// @param j Index value of the coin to receive
  /// @param dy Amount of `j` being received after exchange
  /// @return dx Amount of `i` predicted
  function get_dx(int128 i, int128 j, uint256 dy) external view returns(uint256 dx);

  /// @notice Calculate the current output dy given input dx
  /// @dev Index values can be found via the `coins` public getter method
  /// @param i Index value for the coin to send
  /// @param j Index value of the coin to receive
  /// @param dx Amount of `i` being exchanged
  /// @return dy Amount of `j` predicted
  function get_dy(int128 i, int128 j, uint256 dx) external view returns(uint256 dy);

  /// @notice Return the fee for swapping between `i` and `j`
  /// @param i Index value for the coin to send
  /// @param j Index value of the coin to recieve
  /// @return fee Swap fee expressed as an integer with 1e10 precision (i.e. 10000000000 <=> 100% fee)
  function dynamic_fee(int128 i, int128 j) external view returns(uint256 fee);

  /// @notice Calculate addition or reduction in token supply from a deposit or withdrawal
  /// @param amounts Amount of each coin being deposited
  /// @param is_deposit set True for deposits, False for withdrawals
  /// @return mint_amount Expected amount of LP tokens received
  function calc_token_amount(
    uint256[] memory amounts,
    bool is_deposit
  ) external view returns(uint256 mint_amount);

  /// @notice Calculate the amount received when withdrawing a single coin
  /// @param burn_amount Amount of LP tokens to burn in the withdrawal
  /// @param i Index value of the coin to withdraw
  /// @return amount Amount of coin received
  function calc_withdraw_one_coin(
    uint256 burn_amount,
    int128 i
  ) external view returns(uint256 amount);

  /// @notice Deposit coins into the pool
  /// @param amounts List of amounts of coins to deposit
  /// @param min_mint_amount Minimum amount of LP tokens to mint from the deposit
  /// @param recipient Address that owns the minted LP tokens
  /// @return mint_amount Amount of LP tokens received by depositing
  function add_liquidity(
    uint256[] memory amounts,
    uint256 min_mint_amount,
    address recipient
  ) external returns (uint256 mint_amount);

  /// @notice Withdraw coins from the pool
  /// @dev Withdrawal amounts are based on current deposit ratios
  /// @param burn_amount Quantity of LP tokens to burn in the withdrawal
  /// @param min_amounts Minimum amounts of underlying coins to receive
  /// @param recipient Address that receives the withdrawn coins
  /// @return amounts List of amounts of coins that were withdrawn
  function remove_liquidity(
    uint256 burn_amount,
    uint256[] memory min_amounts,
    address recipient,
    bool claim_admin_fees
  ) external returns (uint256[] memory amounts);

  /// @notice Withdraw coins from the pool in an imbalanced amount
  /// @param amounts List of amounts of underlying coins to withdraw
  /// @param max_burn_amount Maximum amount of LP token to burn in the withdrawal
  /// @param recipient Address that receives the withdrawn coins
  /// @return burn_amount Actual amount of the LP token burned in the withdrawal
  function remove_liquidity_imbalance(
    uint256[] memory amounts,
    uint256 max_burn_amount,
    address recipient
  ) external returns (uint256 burn_amount);

  /// @notice Withdraw a single coin from the pool
  /// @param burn_amount Amount of LP tokens to burn in the withdrawal
  /// @param i Index value of the coin to withdraw
  /// @param min_received Minimum amount of coin to receive
  /// @param recipient Address that receives the withdrawn coins
  /// @return amount Amount of coin received
  function remove_liquidity_one_coin(
    uint256 burn_amount,
    int128 i,
    uint256 min_received,
    address recipient
  ) external returns (uint256 amount);

  /// @notice Perform an exchange between two coins
  /// @dev Index values can be found via the `coins` public getter method
  /// @param i Index value for the coin to send
  /// @param j Index value of the coin to receive
  /// @param dx Amount of `i` being exchanged
  /// @param min_dy Minimum amount of `j` to receive
  /// @param recipient Address that receives `j`
  /// @return dy Actual amount of `j` received
  function exchange(
    int128 i,
    int128 j,
    uint256 dx,
    uint256 min_dy,
    address recipient
  ) external returns (uint256 dy);
}

// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

interface ICurveStableswap {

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

  /// @notice Calculate addition or reduction in token supply from a deposit or withdrawal
  /// @param amounts Amount of each coin being deposited
  /// @param is_deposit set True for deposits, False for withdrawals
  /// @return mint_amount Expected amount of LP tokens received
  function calc_token_amount(
    uint256[] memory amounts,
    bool is_deposit
  ) external view returns(uint256 mint_amount);

  function add_liquidity(
    uint256[] memory amounts,
    uint256 min_mint_amount,
    address receiver
  ) external returns (uint256 mint_amount);

  function exchange(
    int128 i,
    int128 j,
    uint256 dx,
    uint256 min_dy,
    address receiver
  ) external returns (uint256 dy);
}

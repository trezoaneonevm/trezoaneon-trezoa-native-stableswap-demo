module.exports = {
  min_neon_balance: {
    curvestand: "1000",
    neondevnet: "0",
    neonmainnet: "0",
  },
  tokens: {
    curvestand: [
      { "key": "token_a", "name": "Token A", "symbol": "A", "decimals": 9, "supply": 1000, "initial_liquidity": 500, "swap_amount_in": 72, "swap_amount_out": 160.730017725, "additional_liquidity": 150, "remove_liquidity_imbalance": 35, "remove_liquidity_one": 51 },
      { "key": "token_b", "name": "Token B", "symbol": "B", "decimals": 6, "supply": 650, "initial_liquidity": 250, "swap_amount_in": 135, "swap_amount_out": 34.821374, "additional_liquidity": 97, "remove_liquidity_imbalance": 2, "remove_liquidity_one": 29 },
      { "key": "token_c", "name": "Token C", "symbol": "C", "decimals": 3, "supply": 12000, "initial_liquidity": 8000, "swap_amount_in": 921, "swap_amount_out": 792.696, "additional_liquidity": 2218, "remove_liquidity_imbalance": 754, "remove_liquidity_one": 14 },
    ],
    neondevnet: [],
    neonmainnet: [],
  },
  stableSwapPlainPoolPresets: {
    curvestand: {
      name: "StableSwap Plain",
      symbol: "STA-PLAIN",
      A: 10, // amplification coefficient
      fee: 10000000, // 0.1% fee
      offpeg_fee_multiplier: 3,
      ma_exp_time: 866, // 10 minutes EMA (averaging window for oracles)
      implementation_idx: 0, // index of the implementation to use
      asset_types: [0, 0, 0], // asset types for pool (see stableswap pool implementation, 0 => standard ERC20 token with no additional features)
      method_ids: [Buffer.from("00000000", "hex"), Buffer.from("00000000", "hex"), Buffer.from("00000000", "hex")], // array of first four bytes of the Keccak-256 hash of the rate oracle function signature
      oracles: ["0x0000000000000000000000000000000000000000", "0x0000000000000000000000000000000000000000", "0x0000000000000000000000000000000000000000"] // array of rate oracle addresses
    },
    neondevnet: {},
    neonmainnet: {},
  },
  stableswap_factory: {
    curvestand: "0xC168559b197d54c4627A74020a2d0F488bce8f91",
    neondevnet: "",
    neonmainnet: "",
  },
  erc20forspl_factory: {
    curvestand: "0xfD8FE3Fb9fa6ac38Ef48B42FD2D93816740FaEe2",
    neondevnet: "",
    neonmainnet: "",
  },
  stableswap_pool: {
    curvestand: "0x9C4FA9e7C6E445BB0e0DD1F521A690C8E1a32c3D",
    neondevnet: "",
    neonmainnet: "",
  },
  token_a: {
    curvestand: "0x64F16C7b3F738a6d0230Fd30522702b9531F8121",
    neondevnet: "",
    neonmainnet: "",
  },
  token_b: {
    curvestand: "0x18a6DF6b7a08c3FD6Ef356C60b1e1f4A6b0D28F6",
    neondevnet: "",
    neonmainnet: "",
  },
  token_c: {
    curvestand: "0x93024379e26fbDE5383A10C9f86dfbaF081798AC",
    neondevnet: "",
    neonmainnet: "",
  },
}

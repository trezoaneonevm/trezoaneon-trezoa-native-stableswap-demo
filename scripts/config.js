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
    },
    neondevnet: {},
    neonmainnet: {},
  },
  stableswap_factory: {
    curvestand: "0x34e07484FF8114d222c7fd5165a0f2E6D5bC1d22",
    neondevnet: "",
    neonmainnet: "",
  },
  erc20forspl_factory: {
    curvestand: "0xbd90a5d55955d3b6fB23459f86c3988c611CcEf0",
    neondevnet: "",
    neonmainnet: "",
  },
  stableswap_pool: {
    curvestand: "0x2B64Ee67058E9E20A644e54132Be9236F49a0835",
    neondevnet: "",
    neonmainnet: "",
  },
  token_a: {
    curvestand: "0x22b50737fbA0864631b3CA6cFd5A5318DAc7Aaa4",
    neondevnet: "",
    neonmainnet: "",
  },
  token_b: {
    curvestand: "0x6049Dcc5Ad58E718Ff72A5eE72f58eB32eFb83F9",
    neondevnet: "",
    neonmainnet: "",
  },
  token_c: {
    curvestand: "",
    neondevnet: "",
    neonmainnet: "",
  },
}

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
    curvestand:  "0xe7a3cF9DE2F37a442fafBb86d9e5a692996b3709", // "0xC168559b197d54c4627A74020a2d0F488bce8f91",
    neondevnet: "",
    neonmainnet: "",
  },
  erc20forspl_factory: {
    curvestand: "0x13aEE44286FBce3e6aa9aE14EFbAfE6cb196Cf53",
    neondevnet: "",
    neonmainnet: "",
  },
  stableswap_pool: {
    curvestand:  "0x77572Cb3A5dE84954C49B4dc184ae1Bd7143F7aE",
    neondevnet: "",
    neonmainnet: "",
  },
  token_a: {
    curvestand:  "0xF27C586601024e7cdE197412E309cB6edb3BE0B1",
    neondevnet: "",
    neonmainnet: "",
  },
  token_b: {
    curvestand:  "0xD91D11ea097166B18A60a766e9bA75532E590461",
    neondevnet: "",
    neonmainnet: "",
  },
  token_c: {
    curvestand:  "0x3C8d4603dB0cdA4d105781A79eda57BA531623C5",
    neondevnet: "",
    neonmainnet: "",
  },
}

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
    curvestand:  "0xFc607E9691063569682B4b259FD013a6bB0D86BC", // "0xC168559b197d54c4627A74020a2d0F488bce8f91",
    neondevnet: "",
    neonmainnet: "",
  },
  erc20forspl_factory: {
    curvestand: "0xb3063156342af198FcB66E519d4025D363f3C0Ab",
    neondevnet: "",
    neonmainnet: "",
  },
  stableswap_pool: {
    curvestand:  "0x496d7ecf6179CE4742f343243A1DDF429f2FaF30",
    neondevnet: "",
    neonmainnet: "",
  },
  token_a: {
    curvestand:  "0xf06F9269CcD6e9fe8E2338B4b4BF1Ef7886A5Cf3",
    neondevnet: "",
    neonmainnet: "",
  },
  token_b: {
    curvestand:  "0xeb9092bc7521a2f9a6644b426334825d390ad97f",
    neondevnet: "",
    neonmainnet: "",
  },
  token_c: {
    curvestand:  "0x6fEddBa08ec5c86A6Ad252129fB584ea60C1F225",
    neondevnet: "",
    neonmainnet: "",
  },
}

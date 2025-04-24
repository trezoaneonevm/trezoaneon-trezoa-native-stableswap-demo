module.exports = {
  min_neon_balance: {
    curvestand: "1000",
    neondevnet: "100",
    neonmainnet: "0",
  },
  tokens: {
    curvestand: [
      { "key": "token_a", "name": "Token A", "symbol": "A", "decimals": 9, "supply": 1000, "initial_liquidity": 500, "swap_amount_in": 72, "swap_amount_out": 160.730017725, "additional_liquidity": 150, "remove_liquidity_imbalance": 35, "remove_liquidity_one": 51 },
      { "key": "token_b", "name": "Token B", "symbol": "B", "decimals": 6, "supply": 650, "initial_liquidity": 250, "swap_amount_in": 135, "swap_amount_out": 34.821374, "additional_liquidity": 97, "remove_liquidity_imbalance": 2, "remove_liquidity_one": 29 },
      { "key": "token_c", "name": "Token C", "symbol": "C", "decimals": 3, "supply": 12000, "initial_liquidity": 8000, "swap_amount_in": 921, "swap_amount_out": 792.696, "additional_liquidity": 2218, "remove_liquidity_imbalance": 754, "remove_liquidity_one": 14 },
      { "key": "f_usdt", "name": "fUSDT (Curve Demo)", "symbol": "fUSDT", "decimals": 6, "supply": 12000, "initial_liquidity": 8000, "swap_amount_in": 650, "swap_amount_out": 160.730017725, "additional_liquidity": 2218, "remove_liquidity_imbalance": 754, "remove_liquidity_one": 14 },
      { "key": "f_usdc", "name": "fUSDC (Curve Demo)", "symbol": "fUSDC", "decimals": 6, "supply": 12000, "initial_liquidity": 6000, "swap_amount_in": 740, "swap_amount_out": 792.696, "additional_liquidity": 2218, "remove_liquidity_imbalance": 754, "remove_liquidity_one": 14 },
      { "key": "f_wsol", "name": "fwSOL (Curve Demo)", "symbol": "fwSOL", "decimals": 9, "supply": 12000, "initial_liquidity": 1000, "swap_amount_in": 100, "swap_amount_out": 792.696, "additional_liquidity": 2218, "remove_liquidity_imbalance": 754, "remove_liquidity_one": 14 },
    ],
    neondevnet: [
      { "key": "f_usdt", "name": "fUSDT (Curve Demo)", "symbol": "fUSDT", "decimals": 6, "supply": 12000, "initial_liquidity": 8000, "swap_amount_in": 650, "swap_amount_out": 160.730017725, "additional_liquidity": 2218, "remove_liquidity_imbalance": 754, "remove_liquidity_one": 14 },
      { "key": "f_usdc", "name": "fUSDC (Curve Demo)", "symbol": "fUSDC", "decimals": 6, "supply": 12000, "initial_liquidity": 6000, "swap_amount_in": 740, "swap_amount_out": 792.696, "additional_liquidity": 2218, "remove_liquidity_imbalance": 754, "remove_liquidity_one": 14 },
      { "key": "f_wsol", "name": "fwSOL (Curve Demo)", "symbol": "fwSOL", "decimals": 9, "supply": 12000, "initial_liquidity": 1000, "swap_amount_in": 100, "swap_amount_out": 792.696, "additional_liquidity": 2218, "remove_liquidity_imbalance": 754, "remove_liquidity_one": 14 },
    ],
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
    curvestand:  "0xFc607E9691063569682B4b259FD013a6bB0D86BC",
    neondevnet: "0x1F79C367aEC8931C1a41556d72F885E108a98212",
    neonmainnet: "",
  },
  erc20forspl_factory: {
    curvestand: "0xb3063156342af198FcB66E519d4025D363f3C0Ab",
    neondevnet: "0xF6b17787154C418d5773Ea22Afc87A95CAA3e957",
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
  f_usdt: {
    curvestand:  "0x21D45B83Ee35e9C95d3Ebd382d2A993555C5f11a",
    neondevnet: "0xEB5DceB401b1BD073e241E39FFC554f54d598D4C",
    neonmainnet: "",
  },
  f_usdc: {
    curvestand:  "0xD86Bb5E0e56c6ce2A16A9F4D50fA6178802d4a01",
    neondevnet: "0xdB1196799230409128179D3FEAa95D6a9fc34cB5",
    neonmainnet: "",
  },
  f_wsol: {
    curvestand:  "0xc854E38fCd4efDE0e8B8F2B6F2769E87C976C333",
    neondevnet: "0x172e2CE144926a94c17d69E69D662449520002Cc",
    neonmainnet: "",
  },
  w_sol: {
    curvestand:  "",
    neondevnet: "0xc7Fc9b46e479c5Cb42f6C458D1881e55E6B7986c",
    neonmainnet: "",
  },
  usdc: {
    curvestand:  "",
    neondevnet: "0x512E48836Cd42F3eB6f50CEd9ffD81E0a7F15103",
    neonmainnet: "",
  },
}

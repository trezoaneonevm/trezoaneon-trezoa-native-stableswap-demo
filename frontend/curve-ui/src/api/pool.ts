import {
  createScheduledNeonEvmMultipleTransaction,
  EstimateScheduledTransaction,
  HexString,
  logJson,
  MultipleTransactions,
  NeonAddress,
  NO_CHILD_INDEX,
  ScheduledTransaction
} from '@neonevm/solana-sign';
import { Contract, ethers, JsonRpcProvider } from 'ethers';
import { curveStableSwapFactoryAbi, curveStableSwapPoolAbi, erc20ForSplAbi } from '../data';
import {
  CreatePoolParams,
  CSPLToken,
  PoolInfo,
  PoolTokensResponse,
  StableSwapPoolFormData,
  SwapTokensResponse,
  TransactionGas
} from '../models';
import bs58 from 'bs58';

export async function getPoolList(provider: JsonRpcProvider, stableSwapFactory: NeonAddress): Promise<NeonAddress[]> {
  const stableSwapFactoryContract = new Contract(stableSwapFactory, curveStableSwapFactoryAbi, provider);
  const count = await stableSwapFactoryContract.pool_count();
  const poolsReq = [];
  for (let i = 0; i < count; i++) {
    poolsReq.push(stableSwapFactoryContract.pool_list(i));
  }
  return Promise.all(poolsReq);
}

export async function getTokenInfo(provider: JsonRpcProvider, tokenAddress: NeonAddress): Promise<CSPLToken> {
  const token = new Contract(tokenAddress, erc20ForSplAbi, provider);
  const [
    tokenName,
    tokenSymbol,
    tokenDecimals,
    tokenMint
  ] = await Promise.all([token.name(), token.symbol(), token.decimals(), token.tokenMint()]);
  const address_spl = bs58.encode(ethers.getBytes(tokenMint));

  return {
    address: tokenAddress,
    address_spl: address_spl,
    name: tokenName,
    symbol: tokenSymbol,
    decimals: Number(tokenDecimals)
  };
}

export async function getPoolInfo(provider: JsonRpcProvider, stableSwapFactory: NeonAddress, stableSwapPool: NeonAddress): Promise<PoolTokensResponse> {
  const stableSwapFactoryContract = new Contract(stableSwapFactory, curveStableSwapFactoryAbi, provider);
  const stableSwapPoolContract = new Contract(stableSwapPool, curveStableSwapPoolAbi, provider);
  const poolReqs = [
    stableSwapPoolContract.name(),
    stableSwapPoolContract.symbol(),
    stableSwapPoolContract.decimals(),
    stableSwapPoolContract.version()
  ];
  const coins: string[] = Array.from(await stableSwapFactoryContract.get_coins(stableSwapPool));
  const balancesReq = [];
  const feesReq = [];
  for (let i = 0; i < coins.length; i++) {
    balancesReq.push(stableSwapPoolContract.balances(i));
    const j = i < coins.length - 1 ? i + 1 : 0;
    feesReq.push(stableSwapPoolContract.dynamic_fee(i, j));
  }
  const [name, symbol, decimals, version] = await Promise.all(poolReqs);
  const balances: number[] = await Promise.all(balancesReq);
  const fees: number[] = await Promise.all(feesReq);
  const pool: PoolInfo = { name, symbol, decimals, version };
  return { pool, coins, balances, fees };
}

export function createStableSwapPoolData(stableSwapFactoryContract: Contract, neonWallet: NeonAddress, data: StableSwapPoolFormData): EstimateScheduledTransaction {
  const {
    name,
    symbol,
    tokens,
    amplification,
    fee,
    offpeg_fee_multiplier,
    ma_exp_time,
    implementation_idx
  } = data;
  const asset_types: number[] = [];
  const method_ids: Buffer[] = [];
  const oracles: string[] = [];
  tokens.forEach((_) => {
    asset_types.push(0); // asset type for pool (see stableswap pool implementation, 0 => standard ERC20 token with no additional features)
    method_ids.push(Buffer.from('00000000', 'hex')); // first four bytes of the Keccak-256 hash of the rate oracle function signature
    oracles.push('0x0000000000000000000000000000000000000000'); // rate oracle address
  });
  const deployPoolData = stableSwapFactoryContract.interface.encodeFunctionData('deploy_plain_pool', [
    name,
    symbol,
    tokens,
    amplification,
    fee,
    offpeg_fee_multiplier,
    ma_exp_time,
    implementation_idx,
    asset_types,
    method_ids,
    oracles
  ]);

  return {
    from: neonWallet,
    to: stableSwapFactoryContract.target as HexString,
    data: deployPoolData
  };
}

export async function createPoolMultipleWithGasFee(params: CreatePoolParams, transactionData: EstimateScheduledTransaction[], transactionGas: TransactionGas): Promise<SwapTokensResponse> {
  const {
    neonEvmProgram,
    solanaUser,
    nonce,
    chainId
  } = params;

  const multiple = new MultipleTransactions(nonce, transactionGas.maxFeePerGas, transactionGas.maxPriorityFeePerGas);

  const transactions: ScheduledTransaction[] = [];
  for (let i = 0; i < transactionData.length; i++) {
    const data = transactionData[i];
    const scheduledTransaction = new ScheduledTransaction({
      index: i,
      nonce,
      chainId,
      payer: data.from,
      target: data.to,
      callData: data.data,
      maxFeePerGas: transactionGas.maxFeePerGas,
      maxPriorityFeePerGas: transactionGas.maxPriorityFeePerGas,
      gasLimit: transactionGas.gasLimit[i]
    });
    const childIndex = i === transactionData.length - 1 ? NO_CHILD_INDEX : i + 1;
    const successLimit = i === 0 ? 0 : 1;
    multiple.addTransaction(scheduledTransaction, childIndex, successLimit);
    transactions.push(scheduledTransaction);
  }

  // [1] scheduled trxs
  const scheduledTransaction = createScheduledNeonEvmMultipleTransaction({
    chainId: chainId,
    neonEvmProgram: neonEvmProgram,
    neonTransaction: multiple.data,
    signerAddress: solanaUser.publicKey,
    tokenMintAddress: solanaUser.tokenMint,
    neonWallet: solanaUser.neonWallet,
    neonWalletNonce: nonce
  });

  logJson(transactions.map(d => d.data));

  return {
    scheduledTransaction,
    transactions
  };
}

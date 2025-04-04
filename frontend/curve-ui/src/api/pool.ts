import { NeonAddress } from '@neonevm/solana-sign';
import { Contract, JsonRpcProvider } from 'ethers';
import { curveStableSwapFactoryAbi, curveStableSwapPoolAbi } from '../data';
import { PoolInfo, PoolTokensResponse } from '../models';

export async function getPoolList(provider: JsonRpcProvider, stableSwapFactory: NeonAddress): Promise<NeonAddress[]> {
  const stableSwapFactoryContract = new Contract(stableSwapFactory, curveStableSwapFactoryAbi, provider);
  const count = await stableSwapFactoryContract.pool_count();
  const poolsReq = [];
  for (let i = 0; i < count; i++) {
    poolsReq.push(stableSwapFactoryContract.pool_list(i));
  }
  return Promise.all(poolsReq);
}

export async function getPoolTokens(provider: JsonRpcProvider, stableSwapFactory: NeonAddress, stableSwapPool: NeonAddress): Promise<PoolTokensResponse> {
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

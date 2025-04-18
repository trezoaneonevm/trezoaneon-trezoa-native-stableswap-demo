import { EstimateScheduledTransaction, NeonAddress } from '@neonevm/solana-sign';
import { Contract, Interface, parseUnits } from 'ethers';
import { addresses, erc20ForSplAbi } from '../data';
import { CSPLToken, SwapTokenData } from '../models';

export async function getPoolCoins(stableSwapFactoryContract: Contract, stableSwapPool: NeonAddress): Promise<NeonAddress[]> {
  return Array.from(await stableSwapFactoryContract.get_coins(stableSwapPool));
}

export async function getPoolTokens(stableSwapFactoryContract: Contract, stableSwapPool: NeonAddress): Promise<CSPLToken[]> {
  const result: CSPLToken[] = [];
  const { tokens } = addresses;
  const items: NeonAddress[] = Array.from(await stableSwapFactoryContract.get_coins(stableSwapPool));
  for (const address of items) {
    const id = tokens.findIndex(i => i.address === address);
    if (id === -1) {
      result.push(tokens[id]);
    }
  }
  return result;
}

export async function estimateStableSwapAmount(poolContract: Contract, poolTokens: NeonAddress[], tokenFrom: CSPLToken, tokenTo: CSPLToken, amountFrom: string): Promise<any> {
  const fullAmountFrom = parseUnits(amountFrom, tokenFrom.decimals);
  const indexFrom = poolTokens.findIndex(i => i === tokenFrom.address);
  const indexTo = poolTokens.findIndex(i => i === tokenTo.address);
  return poolContract.get_dy(indexFrom, indexTo, fullAmountFrom);
}

export function approveTokenTransactionData(data: SwapTokenData): EstimateScheduledTransaction {
  const {
    stableSwapPool,
    amountFrom,
    tokenFrom,
    solanaUser
  } = data;

  const erc20ForSPL = new Interface(erc20ForSplAbi);

  return {
    from: solanaUser.neonWallet,
    to: tokenFrom.address,
    data: erc20ForSPL.encodeFunctionData('approve', [stableSwapPool, parseUnits(amountFrom.toString(), tokenFrom.decimals)])
  };
}

export async function swapTokenTransactionData(data: SwapTokenData): Promise<EstimateScheduledTransaction> {
  const {
    amountFrom,
    tokenFrom,
    tokenTo,
    solanaUser,
    stableSwapPool,
    stableSwapPoolContract,
    poolTokens
  } = data;

  const fullAmountFrom = parseUnits(amountFrom.toString(), tokenFrom.decimals);
  const indexFrom = poolTokens.findIndex(i => i === tokenFrom.address);
  const indexTo = poolTokens.findIndex(i => i === tokenTo.address);
  const dyQuote = await stableSwapPoolContract.get_dy(indexFrom, indexTo, fullAmountFrom);
  const swapData = stableSwapPoolContract.interface.encodeFunctionData('exchange', [
    indexFrom,
    indexTo,
    fullAmountFrom,
    dyQuote,
    solanaUser.neonWallet
  ]);
  return {
    from: solanaUser.neonWallet,
    to: stableSwapPool,
    data: swapData
  };
}

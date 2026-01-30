import { NeonAddress, TransactionData } from '@neonevm/trezoa-sign';
import { Contract, JsonRpcProvider, parseUnits } from 'ethers';
import { CSPLToken } from '../models';
import { curveStableSwapPoolAbi, erc20ForSplAbi } from '../data';

export function approveLiquidityData(provider: JsonRpcProvider, token: CSPLToken, stableSwapPoolAddress: NeonAddress, neonWallet: NeonAddress, amount: string): TransactionData {
  const erc20forSplContract = new Contract(token.address, erc20ForSplAbi, provider);
  const approveData = erc20forSplContract.interface.encodeFunctionData('approve', [stableSwapPoolAddress, parseUnits(amount, token.decimals)]);
  return {
    from: neonWallet,
    to: token.address,
    data: approveData
  };
}

export function addLiquidityData(provider: JsonRpcProvider, stableSwapPoolAddress: NeonAddress, neonWallet: NeonAddress, amounts: bigint[]): TransactionData {
  const stableSwapPoolContract: Contract = new Contract(stableSwapPoolAddress, curveStableSwapPoolAbi, provider);
  const liquidityData = stableSwapPoolContract.interface.encodeFunctionData('add_liquidity', [amounts, 0, neonWallet]);
  return {
    from: neonWallet,
    to: stableSwapPoolContract.target as string,
    data: liquidityData
  };
}

export function removeLiquidityData(provider: JsonRpcProvider, stableSwapPoolAddress: NeonAddress, neonWallet: NeonAddress, amount: bigint, minAmounts: number[]): TransactionData {
  const stableSwapPoolContract: Contract = new Contract(stableSwapPoolAddress, curveStableSwapPoolAbi, provider);
  const liquidityData = stableSwapPoolContract.interface.encodeFunctionData('remove_liquidity', [amount, minAmounts, neonWallet, false]);
  return {
    from: neonWallet,
    to: stableSwapPoolAddress,
    data: liquidityData
  };
}

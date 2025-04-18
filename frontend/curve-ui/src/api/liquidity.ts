import {
  createScheduledNeonEvmMultipleTransaction,
  EstimateScheduledTransaction,
  logJson,
  MultipleTransactions,
  NeonAddress,
  NO_CHILD_INDEX,
  ScheduledTransaction
} from '@neonevm/solana-sign';
import { TransactionInstruction } from '@solana/web3.js';
import { Contract, JsonRpcProvider, parseUnits } from 'ethers';
import { CreatePoolParams, CSPLToken, SwapTokensResponse, TransactionGas } from '../models';
import { curveStableSwapPoolAbi, erc20ForSplAbi } from '../data';

export function approveLiquidityData(provider: JsonRpcProvider, token: CSPLToken, stableSwapPoolAddress: NeonAddress, neonWallet: NeonAddress, amount: string): EstimateScheduledTransaction {
  const erc20forSplContract = new Contract(token.address, erc20ForSplAbi, provider);
  const approveData = erc20forSplContract.interface.encodeFunctionData('approve', [stableSwapPoolAddress, parseUnits(amount, token.decimals)]);
  return {
    from: neonWallet,
    to: token.address,
    data: approveData
  };
}

export function addLiquidityData(provider: JsonRpcProvider, stableSwapPoolAddress: NeonAddress, neonWallet: NeonAddress, amounts: bigint[]): EstimateScheduledTransaction {
  const stableSwapPoolContract: Contract = new Contract(stableSwapPoolAddress, curveStableSwapPoolAbi, provider);
  const liquidityData = stableSwapPoolContract.interface.encodeFunctionData('add_liquidity', [amounts, 0, neonWallet]);
  return {
    from: neonWallet,
    to: stableSwapPoolContract.target as string,
    data: liquidityData
  };
}

export function removeLiquidityData(provider: JsonRpcProvider, stableSwapPoolAddress: NeonAddress, neonWallet: NeonAddress, amount: bigint, minAmounts: number[]): EstimateScheduledTransaction {
  const stableSwapPoolContract: Contract = new Contract(stableSwapPoolAddress, curveStableSwapPoolAbi, provider);
  const liquidityData = stableSwapPoolContract.interface.encodeFunctionData('remove_liquidity', [amount, minAmounts, neonWallet, false]);
  return {
    from: neonWallet,
    to: stableSwapPoolAddress,
    data: liquidityData
  };
}

export async function createMultipleTransactionWithGasFee(params: CreatePoolParams, transactionGas: TransactionGas, scheduledTransactions: EstimateScheduledTransaction[], instructions: TransactionInstruction[] = []): Promise<SwapTokensResponse> {
  const {
    neonEvmProgram,
    solanaUser,
    nonce,
    chainId
  } = params;

  const multiple = new MultipleTransactions(nonce, transactionGas.maxFeePerGas, transactionGas.maxPriorityFeePerGas);

  const transactions: ScheduledTransaction[] = [];
  for (let i = 0; i < scheduledTransactions.length; i++) {
    const data = scheduledTransactions[i];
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
    const childIndex = i === scheduledTransactions.length - 1 ? NO_CHILD_INDEX : i + 1;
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

  if (instructions.length > 0) {
    for (const instruction of instructions) {
      scheduledTransaction.instructions.unshift(instruction);
    }
  }

  logJson(transactions.map(d => d.data));

  return {
    scheduledTransaction,
    transactions
  };
}

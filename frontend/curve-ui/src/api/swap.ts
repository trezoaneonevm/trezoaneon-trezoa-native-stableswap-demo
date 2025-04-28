import { Connection, PublicKey, TransactionInstruction } from '@solana/web3.js';
import {
  createApproveInstruction,
  createAssociatedTokenAccountInstruction,
  getAccount,
  getAssociatedTokenAddressSync
} from '@solana/spl-token';
import {
  createScheduledNeonEvmMultipleTransaction,
  EstimatedScheduledGasPayData,
  EstimateScheduledTransaction,
  logJson,
  MultipleTransactions,
  NeonProxyRpcApi,
  neonWalletProgramAddress,
  NO_CHILD_INDEX,
  ScheduledTransaction,
  SolanaNeonAccount
} from '@neonevm/solana-sign';
import { toFullAmount } from '@neonevm/token-transfer-core';
import { CSPLToken, SwapTokenData, SwapTokensResponse, TransactionGas } from '../models';

export async function estimateScheduledGas(proxyApi: NeonProxyRpcApi, data: EstimatedScheduledGasPayData): Promise<TransactionGas> {
  let { maxPriorityFeePerGas, maxFeePerGas } = await proxyApi.getMaxFeePerGas();
  let gasLimit = data.transactions.map(_ => 1e7);
  try {
    const { result, error } = await proxyApi.estimateScheduledGas(data);
    logJson(error);
    if (result) {
      logJson(result);
      maxFeePerGas = parseInt(result.maxFeePerGas, 16);
      maxPriorityFeePerGas = parseInt(result.maxPriorityFeePerGas, 16);
      gasLimit = result.gasList.map(i => parseInt(i, 16));
    }
  } catch (e) {
    console.log(e);
  }
  return { gasLimit, maxFeePerGas, maxPriorityFeePerGas };
}

export async function swapTokensMultipleWithGasFee(params: SwapTokenData, transactionData: EstimateScheduledTransaction[], transactionGas: TransactionGas, instructions: TransactionInstruction[] = []): Promise<SwapTokensResponse> {
  const {
    neonEvmProgram,
    solanaUser,
    nonce,
    chainId,
    connection,
    tokenTo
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

  if (instructions.length > 0) {
    for (const instruction of instructions) {
      scheduledTransaction.instructions.unshift(instruction);
    }
  }

  // [0?] create ata
  const instruction = await createATAInstruction(connection, solanaUser, tokenTo);
  if (instruction) {
    scheduledTransaction.instructions.unshift(instruction);
  }

  logJson(transactions.map(d => d.data));

  return {
    scheduledTransaction,
    transactions
  };
}

export async function approveTokenV2Instruction(connection: Connection, solanaUser: SolanaNeonAccount, neonEvmProgram: PublicKey, token: CSPLToken, amount: string): Promise<TransactionInstruction | null> {
  const fullAmount = toFullAmount(amount, token.decimals);
  const tokenATA = getAssociatedTokenAddressSync(new PublicKey(token.address_spl), solanaUser.publicKey);
  const [delegatePDA] = neonWalletProgramAddress(token.address, neonEvmProgram);
  try {
    const tokenATAAccount = await getAccount(connection, tokenATA);
    if (!(tokenATAAccount.delegate?.equals(delegatePDA) && tokenATAAccount.delegatedAmount > fullAmount)) {
      return createApproveInstruction(tokenATA, delegatePDA, solanaUser.publicKey, fullAmount);
    }
  } catch (e) {
    console.error(e);
  }
  return null;
}

export async function createATAInstruction(connection: Connection, solanaUser: SolanaNeonAccount, token: CSPLToken): Promise<TransactionInstruction | null> {
  const tokenMint = new PublicKey(token.address_spl);
  const ata = getAssociatedTokenAddressSync(tokenMint, solanaUser.publicKey);

  const account = await connection.getAccountInfo(ata);
  let instruction = null;
  if (!account) {
    instruction = createAssociatedTokenAccountInstruction(solanaUser.publicKey, ata, solanaUser.publicKey, tokenMint);
  }
  return instruction;
}

export * from './pool.ts';

import { TPLToken } from '@neonevm/token-transfer-core';
import {
  NeonAddress,
  NeonProxyRpcApi,
  ScheduledTransaction,
  ScheduledTreeAccount,
  SolanaAddress,
  SolanaNeonAccount,
  TransactionStatus
} from '@neonevm/trezoa-sign';
import { Connection, PublicKey, Transaction } from '@trezoa/web3.js';
import { Contract, JsonRpcProvider } from 'ethers';

// @ts-ignore
export interface CSPLToken extends TPLToken {
  chainId?: number;
  logoURI?: string;
}

export interface TokensList {
  contracts: {
    stableSwapFactory: string;
    stableSwapPool: string;
    erc20ForSPLFactory: string;
  };
  tokens: CSPLToken[];
  airdrop?: string[];
}


export interface TokensListResponse {
  tokensV1: CSPLToken[];
  tokensV2: CSPLToken[];
  airdrop?: string[];
}

export interface TransactionResponse {
  transaction: string;
  message?: string;
  payload?: any;
}

export interface TransactionStateResponse {
  lastTrx: number;
  network: SolanaEnvironment;
  token: SolanaAddress;
  wallet: SolanaAddress;
}

export const enum SolanaEnvironment {
  localnet = 'localnet',
  devnet = 'devnet',
  mainnet = 'mainnet'
}

export interface SwapTokenCommonData {
  transactionGas: TransactionGas;
  proxyApi: NeonProxyRpcApi;
  provider: JsonRpcProvider;
  connection: Connection;
  solanaUser: SolanaNeonAccount;
  neonEvmProgram: PublicKey;
  tokenFrom: CSPLToken;
  tokenTo: CSPLToken;
  stableSwapPool: NeonAddress;
  stableSwapFactory: NeonAddress;
  erc20ForSPLFactory: NeonAddress;
  stableSwapPoolContract: Contract;
  stableSwapFactoryContract: Contract;
  poolTokens: NeonAddress[];
  chainId: number;
  amountFrom: number;
  amountTo: number;
  nonce: number;
}

export type SwapTokenData = Omit<SwapTokenCommonData, 'transactionGas'>;

export interface SwapTokensResponse {
  scheduledTransaction: Transaction;
  transactions: ScheduledTransaction[];
}

export interface TransactionGas {
  gasLimit: number[];
  maxFeePerGas: number;
  maxPriorityFeePerGas: number;
}

export interface FormState {
  id: number;
  title: string;
  isCompleted: boolean;
  signature?: string;
  status: TransactionStatus;
  method: (nonce: number) => Promise<SwapTokensResponse>;
  gas?: TransactionGas;
  data?: ScheduledTreeAccount;
}

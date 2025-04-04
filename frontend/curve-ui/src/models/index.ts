import { SPLToken } from '@neonevm/token-transfer-core';
import {
  NeonAddress,
  NeonProxyRpcApi,
  ScheduledTransaction,
  ScheduledTreeAccount,
  SolanaAddress,
  SolanaNeonAccount,
  TransactionStatus
} from '@neonevm/solana-sign';
import { Connection, PublicKey, TokenAmount, Transaction } from '@solana/web3.js';
import { Contract, JsonRpcProvider } from 'ethers';

// @ts-ignore
export interface CSPLToken extends SPLToken {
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

export interface PoolInfo {
  name: string;
  symbol: string;
  decimals: number;
  version: string;
}

export interface PoolTokensResponse {
  pool: PoolInfo;
  coins: NeonAddress[];
  balances: number[];
  fees: number[];
}

export interface TokensListResponse {
  swap: {
    neonTokenTransfer: string;
    router: string;
    factory: string;
    pairs: any;
  };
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

export interface CTokenBalance {
  token: CSPLToken;
  balance?: TokenAmount;
  neonBalance?: bigint;
}

export interface UITab {
  id: number;
  title: string;
  disabled: boolean;
}

export interface SwapTokensResponse {
  scheduledTransaction: Transaction,
  transactions: ScheduledTransaction[]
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

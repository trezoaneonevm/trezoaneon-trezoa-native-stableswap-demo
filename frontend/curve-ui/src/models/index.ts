import { SPLToken } from '@neonevm/token-transfer-core';
import { SolanaAddress } from '@neonevm/solana-sign';

export interface CSPLToken extends SPLToken {
  chainId?: number;
  logoURI?: string;
}

export interface TokensListResponse {
  swap: any;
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

import { NeonAddress, SolanaNeonAccount } from '@neonevm/trezoa-sign';
import { PublicKey } from '@trezoa/web3.js';
import { CSPLToken, TransactionGas } from './index.ts';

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

export interface PoolTokenFeeInfo {
  token: CSPLToken;
  balance: string;
  fee: string;
}

export interface StableSwapPoolFormData {
  name: string;
  symbol: string;
  tokens: NeonAddress[];
  amplification: number;
  fee: number;
  offpeg_fee_multiplier: number;
  ma_exp_time: number;
  implementation_idx: number;
}

export interface CreatePoolParams {
  neonEvmProgram: PublicKey;
  solanaUser: SolanaNeonAccount;
  nonce: number;
  chainId: number;
  transactionGas?: TransactionGas;
}

export interface PoolDepositFormData {
  tokens: { token: NeonAddress; amount: string; }[];
}

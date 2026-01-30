import { Connection, PublicKey, TransactionInstruction } from '@trezoa/web3.js';
import {
  createApproveInstruction,
  createAssociatedTokenAccountInstruction,
  getAccount,
  getAssociatedTokenAddressSync
} from '@trezoa/tpl-token';
import { neonWalletProgramAddress, SolanaNeonAccount } from '@neonevm/trezoa-sign';
import { toFullAmount } from '@neonevm/token-transfer-core';
import { CSPLToken } from '../models';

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

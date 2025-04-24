import { createContext, useContext, useEffect, useMemo } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { Commitment, PublicKey, SendOptions, Transaction } from '@solana/web3.js';
import { solanaTransactionLog } from '@neonevm/token-transfer-core';
import { delay, log, logJson, NeonProxyRpcApi, SolanaNeonAccount } from '@neonevm/solana-sign';
import { useQueryClient } from '@tanstack/react-query';
import { JsonRpcProvider } from 'ethers';
import { simulateTransaction } from '../utils';
import { PROXY_ENV, SOLANA_URL } from '../environments';
import { poolService } from '../pools/services/pool.service.ts';

export interface ProxyConnectionContextData {
  chainId: number;
  tokenMint: PublicKey;
  neonEvmProgram: PublicKey;
  solanaUser: SolanaNeonAccount;
  proxyApi: NeonProxyRpcApi;
  provider: JsonRpcProvider;

  sendTransaction(transaction: Transaction, commitment?: Commitment, options?: SendOptions): Promise<string | undefined>;
}

export const ProxyConnectionContext = createContext<ProxyConnectionContextData>({} as ProxyConnectionContextData);
export const ProxyConnectionProvider = ({ children }: any) => {
  const { connected, publicKey, signTransaction } = useWallet();
  const { connection } = useConnection();
  const queryClient = useQueryClient();
  let watchAccountId: number;

  const { data: proxyState } = poolService.proxyState();
  const {} = poolService.walletBalance(connection, publicKey!);

  const solanaUser = useMemo<SolanaNeonAccount | null>(() => {
    if (connected && publicKey && proxyState) {
      return new SolanaNeonAccount(publicKey, proxyState.evmProgramAddress, proxyState.gasToken.tokenMintAddress, proxyState.chainId);
    }
    return null;
  }, [connected, publicKey, proxyState]);


  const {} = poolService.neonWalletBalance(proxyState!, solanaUser!);

  const sendTransaction = async (transaction: Transaction, commitment: Commitment = 'confirmed', options?: SendOptions): Promise<string | undefined> => {
    if (signTransaction) {
      const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash(commitment);
      transaction.recentBlockhash = transaction.recentBlockhash ? transaction.recentBlockhash : blockhash;
      transaction.lastValidBlockHeight = transaction.lastValidBlockHeight ? transaction.lastValidBlockHeight : lastValidBlockHeight;
      transaction.feePayer = solanaUser?.publicKey;
      const { value } = await simulateTransaction(connection, transaction, commitment);
      logJson(value.err);
      logJson(value.logs);
      const signedTransaction = await signTransaction(transaction);
      solanaTransactionLog(signedTransaction);
      const signature = await connection.sendRawTransaction(signedTransaction.serialize(), options);
      if (PROXY_ENV === 'devnet') {
        await connection.confirmTransaction({
          blockhash,
          lastValidBlockHeight,
          signature
        }, commitment);
      } else {
        await delay(5e3);
      }
      log(`https://explorer.solana.com/tx/${signature}?cluster=custom&customUrl=${SOLANA_URL}`);
      return signature;
    }
  };

  useEffect(() => {
    if (publicKey) {
      watchAccountId = connection.onAccountChange(publicKey, (accountInfo) => {
        const newBalance = accountInfo.lamports;
        queryClient.setQueryData(['walletBalance', publicKey.toString()], newBalance);
      }, { commitment: 'confirmed', encoding: 'jsonParsed' });
    }
    return () => {
      if (watchAccountId) {
        connection.removeAccountChangeListener(watchAccountId).then();
      }
    };
  }, [publicKey, connection]);

  return (
    <ProxyConnectionContext.Provider value={{
      solanaUser: solanaUser!,
      chainId: proxyState?.chainId!,
      tokenMint: proxyState?.gasToken.tokenMintAddress!,
      neonEvmProgram: proxyState?.evmProgramAddress!,
      proxyApi: proxyState?.proxyApi!,
      provider: proxyState?.provider!,
      sendTransaction
    }}>
      {children}
    </ProxyConnectionContext.Provider>
  );
};

export const useProxyConnection = () => useContext(ProxyConnectionContext);

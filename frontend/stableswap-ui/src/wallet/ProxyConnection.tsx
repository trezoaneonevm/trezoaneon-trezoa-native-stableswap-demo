import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useConnection, useWallet } from '@trezoa/wallet-adapter-react';
import { Commitment, PublicKey, SendOptions, Transaction } from '@trezoa/web3.js';
import { solanaTransactionLog } from '@neonevm/token-transfer-core';
import {
  delay,
  log,
  logJson,
  NeonProxyRpcApi,
  NeonProxyRpcInitData,
  SolanaNeonAccount
} from '@neonevm/trezoa-sign';
import { useQueryClient } from '@tanstack/react-query';
import { JsonRpcProvider } from 'ethers';
import { simulateTransaction } from '../utils';
import { NEON_CORE_API_RPC_URL, PROXY_ENV, SOLANA_URL } from '../environments';
import { poolService } from '../pools/services/pool.service';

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
  const { publicKey, signTransaction } = useWallet();
  const [proxyState, setProxyState] = useState<NeonProxyRpcInitData>();
  const { connection } = useConnection();
  const queryClient = useQueryClient();
  let watchAccountId: number;

  const proxyApi = useMemo(() => {
    return new NeonProxyRpcApi(`${NEON_CORE_API_RPC_URL}/trz`);
  }, []);

  const solanaUser = useMemo<SolanaNeonAccount | null>(() => {
    if (publicKey && proxyState) {
      return new SolanaNeonAccount(publicKey, proxyState.programAddress, proxyState.tokenMintAddress, proxyState.chainId);
    }
    return null;
  }, [publicKey, proxyState]);

  const {} = poolService.walletBalance(connection, publicKey!);
  const {} = poolService.neonWalletBalance(proxyApi?.provider!, proxyState?.solanaUser!);

  const sendTransaction = async (transaction: Transaction, commitment: Commitment = 'confirmed', options?: SendOptions): Promise<string | undefined> => {
    if (signTransaction && publicKey) {
      const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash(commitment);
      transaction.recentBlockhash = transaction.recentBlockhash ? transaction.recentBlockhash : blockhash;
      transaction.lastValidBlockHeight = transaction.lastValidBlockHeight ? transaction.lastValidBlockHeight : lastValidBlockHeight;
      transaction.feePayer = publicKey!;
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
      log(`https://explorer.trezoa.com/tx/${signature}?cluster=custom&customUrl=${SOLANA_URL}`);
      return signature;
    }
  };

  useEffect(() => {
    if (publicKey) {
      proxyApi.init(publicKey).then(data => {
        setProxyState(data);
      });
    }
  }, [publicKey]);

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
      tokenMint: proxyState?.tokenMintAddress!,
      neonEvmProgram: proxyState?.programAddress!,
      provider: proxyApi?.provider!,
      proxyApi: proxyApi!,
      sendTransaction
    }}>
      {children}
    </ProxyConnectionContext.Provider>
  );
};

export const useProxyConnection = () => useContext(ProxyConnectionContext);

import { useMemo } from 'react';
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import '@solana/wallet-adapter-react-ui/styles.css';
import { SOLANA_URL } from '../environments';
import { ProxyConnectionProvider } from './ProxyConnection';

export const SolanaWalletProvider = ({ children }: any) => {
  const endpoint = SOLANA_URL;
  const wallets = useMemo(() => [], []);

  return <ConnectionProvider endpoint={endpoint}>
    <WalletProvider wallets={wallets} autoConnect>
      <WalletModalProvider>
        <ProxyConnectionProvider>
          {children}
        </ProxyConnectionProvider>
      </WalletModalProvider>
    </WalletProvider>
  </ConnectionProvider>;
};

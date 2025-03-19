import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useWallet } from '@solana/wallet-adapter-react';
import { useQuery } from '@tanstack/react-query';
import { LAMPORTS_PER_SOL } from '@solana/web3.js';
import { Navigate } from './Navigate';
import './layout.css';

const Header = () => {
  const { publicKey } = useWallet();

  const { data: walletBalance } = useQuery({
    queryKey: [`walletBalance`, publicKey],
    enabled: false,
    staleTime: Infinity
  });

  return <header className={'flex flex-row justify-center transition z-10'}>
    <div className={'flex flex-row items-left justify-between w-full p-2'}>
      <div className="logo">
        <img src="/assets/logo.svg" width="32" height="32" alt="Neon" />
        <span><strong>Swap</strong> Demo</span>
      </div>
      <div className={`flex flex-row items-center justify-center`}>
        <Navigate />
      </div>
      <div className={'flex flex-row gap-[8px] items-center'}>
        <div className="balance">
          {walletBalance > 0 && `${(walletBalance / LAMPORTS_PER_SOL).toFixed(6)} SOL`}
        </div>
        <WalletMultiButton />
      </div>
    </div>
  </header>;
};

export default Header;

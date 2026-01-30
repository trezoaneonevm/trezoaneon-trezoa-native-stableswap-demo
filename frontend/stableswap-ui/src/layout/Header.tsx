import { useMemo } from 'react';
import { WalletMultiButton } from '@trezoa/wallet-adapter-react-ui';
import { useConnection, useWallet } from '@trezoa/wallet-adapter-react';
import { LAMPORTS_PER_SOL } from '@trezoa/web3.js';
import { NavLink } from 'react-router';
import { Navigate } from './Navigate';
import { PROXY_ENV } from '../environments';
import { poolService } from '../pools/services/pool.service.ts';
import './layout.css';

const Header = () => {
  const { publicKey } = useWallet();
  const { connection } = useConnection();

  const { data: walletBalance } = poolService.walletBalance(connection, publicKey!);

  const balance = useMemo(() => {
    if (walletBalance) {
      return `${(walletBalance / LAMPORTS_PER_SOL).toFixed(6)} TRZ`;
    }
    return '';
  }, [walletBalance]);

  return <header className={'flex flex-row justify-center transition z-10'}>
    <div className={'flex flex-row items-left justify-between w-full p-2'}>
      <div className={'flex flex-row items-center justify-center gap-[16px]'}>
        <NavLink className="logo" to={'/'}>
          <img src="/assets/logo.svg" width="32" height="32" alt="Trezoaneon" />
          <span><strong>StableSwap</strong> Demo</span>
          <span>[{PROXY_ENV}]</span>
        </NavLink>
        <div className={`flex flex-row items-center justify-center`}>
          <Navigate />
        </div>
      </div>
      <div className={'flex flex-row gap-[8px] items-center'}>
        {balance && <div className="balance">{balance}</div>}
        <WalletMultiButton />
      </div>
    </div>
  </header>;
};

export default Header;

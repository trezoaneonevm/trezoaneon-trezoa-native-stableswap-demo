import { delay } from '@neonevm/trezoa-sign';
import { useConnection, useWallet } from '@trezoa/wallet-adapter-react';
import { useMemo, useState } from 'react';
import { CSPLToken } from '../../../models';
import { useProxyConnection } from '../../../wallet/ProxyConnection';
import { tokenIcons } from '../../../data';
import { PROXY_ENV } from '../../../environments';
import {
  AMOUNT_AIRDROP,
  AMOUNT_REQUEST,
  AMOUNT_SOL_AIRDROP,
  AMOUNT_SOL_REQUEST,
  EXCLUDED_TOKENS
} from '../TokensModal/TokensModal';
import { lastAridropTransactionState, tokenAirdropTransaction } from '../../../api';
import { poolService } from '../../services/pool.service';
import './TokenItem.css';
import { Transaction } from '@trezoa/web3.js';
import bs58 from 'bs58';

const TRANSACTION_INTERVAL = 60;

interface Props {
  token: CSPLToken;

  tokenSelect(token: CSPLToken): void;
}

function TokenItem({ token, tokenSelect }: Props) {
  const [loading, setLoading] = useState<boolean>(false);
  const [state, setState] = useState<'loading' | 'success' | 'failed' | 'none'>('none');
  const { solanaUser, sendTransaction } = useProxyConnection();
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const { data: addresses } = poolService.addresses();
  const { data: balance, refetch } = poolService.tokenBalance(connection, publicKey!, token?.address_spl!);

  const tokenName = useMemo(() => {
    return token.name ? token.name : '';
  }, [token]);

  const tokenSymbol = useMemo(() => {
    return token.symbol ? token.symbol : '';
  }, [token]);

  const tokenBalance = useMemo(() => {
    const symbol = token.symbol ? token.symbol : '';
    const amount = balance?.uiAmount ?? '';
    return amount ? `${amount} ${symbol}` : '0';
  }, [balance]);

  const tokenIcon = useMemo(() => {
    const symbol = tokenSymbol.toLowerCase();
    const icon = Object.prototype.hasOwnProperty.call(tokenIcons, symbol) ? tokenIcons[symbol] : 'token.svg';
    return `/tokens/${icon}`;
  }, [tokenSymbol]);

  const showAirdrop = useMemo(() => {
    const amount = balance?.uiAmount ?? 0;
    const excludedToken = EXCLUDED_TOKENS.includes(token.address_spl);
    return !!solanaUser && !!addresses?.airdrop?.includes(token.address_spl) &&
      (!excludedToken && AMOUNT_AIRDROP > amount || excludedToken && AMOUNT_SOL_AIRDROP > amount);
  }, [balance?.uiAmount, token.address_spl, solanaUser, addresses?.airdrop]);

  const delayTransaction = async (timestamp: number): Promise<void> => {
    const remainingTime = Math.floor(Date.now() / 1e3) - timestamp;
    if (TRANSACTION_INTERVAL - remainingTime > 0) {
      await delay((TRANSACTION_INTERVAL - remainingTime) * 1e3);
    }
  };

  const handleSelect = (): void => tokenSelect(token);

  const tokenAirdrop = async (token: CSPLToken): Promise<any> => {
    const amount = EXCLUDED_TOKENS.includes(token.address_spl) ? AMOUNT_SOL_REQUEST : AMOUNT_REQUEST;
    const {
      transaction,
      message,
      payload
    } = await tokenAirdropTransaction(solanaUser.publicKey, token, PROXY_ENV, amount);
    if (transaction) {
      const recoveredTransaction = Transaction.from(bs58.decode(transaction));
      await sendTransaction(recoveredTransaction);
    }
    return { transaction, message, payload };
  };

  const handleAirdrop = async (): Promise<void> => {
    setLoading(true);
    setState('loading');
    try {
      const { transaction, message, payload } = await tokenAirdrop(token);
      if (transaction) {
        setState('success');
        await refetch();
        const { lastTrx } = await lastAridropTransactionState(solanaUser.publicKey, token, PROXY_ENV);
        await delayTransaction(lastTrx);
      } else if (payload && Object.prototype.hasOwnProperty.call(payload, 'lastTrx')) {
        setState('failed');
        await delayTransaction(payload['lastTrx']);
      } else {
        throw new Error(message);
      }
    } catch (_) {
      setState('failed');
      const { lastTrx } = await lastAridropTransactionState(solanaUser.publicKey, token, PROXY_ENV);
      await delayTransaction(lastTrx);
    }
    setLoading(false);
    setState('none');
  };

  return <div className="flex flex-col gap-[6px] w-full">
    <div className="flex items-center flex-row gap-[6px] w-full">
      <button type="button" className="token-item" onClick={handleSelect} disabled={loading}>
        <div className="token-content">
          <div className="token-icon">
            <img src={tokenIcon} width="36px" height="36px" alt={tokenSymbol} />
          </div>
          <div className="token-name">{tokenName}</div>
        </div>
        <div className="token-amount">{tokenBalance}</div>
      </button>
      {showAirdrop &&
        <button type="button" className="button-airdrop" onClick={handleAirdrop}
                disabled={loading}
                title="Request tokens">
          {state === 'none' && <img src="/assets/icons/money-receive.svg" alt="Gift..." />}
          {state === 'loading' && <div className="animate-spin">
            <img src="/assets/icons/loading.svg" alt="Loading..." />
          </div>}
          {state === 'success' && <img src="/assets/icons/check.svg" alt="Success" />}
          {state === 'failed' && <img src="/assets/icons/warning.svg" alt="Failed" />}
        </button>}
    </div>
    {false && showAirdrop &&
      <ShowAirdropButton handleAirdrop={handleAirdrop} loading={loading} state={state} />}
  </div>;
}

export function ShowAirdropButton({ handleAirdrop, loading, state }: any) {
  const title = useMemo(() => {
    switch (state) {
      case 'failed':
        return `Too many token requests, please wait`;
    }
    return `Click to get test tokens`;
  }, [state]);

  const icon = useMemo(() => {
    switch (state) {
      case 'failed':
        return `/assets/icons/warning-white.svg`;
    }
    return `/assets/icons/money-receive.svg`;
  }, [state]);

  const warningClass = useMemo(() => {
    switch (state) {
      case 'failed':
        return `warning`;
    }
    return ``;
  }, [state]);

  return <button type="button" className={`notification ${warningClass} w-full`}
                 onClick={handleAirdrop}
                 disabled={loading}>
    <div className="icon">
      <img src={icon} alt="Gift..." />
    </div>
    <div className="notification-description">
      <h4>{title}</h4>
      <p>For one wallet, you can request 10 test tokens per minute.</p>
      <p>{`You can get up to ${AMOUNT_AIRDROP} test tokens.`}</p>
    </div>
  </button>;
}

export default TokenItem;

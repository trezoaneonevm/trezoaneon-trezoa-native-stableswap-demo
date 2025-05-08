import { NeonAddress } from '@neonevm/solana-sign';
import { formatUnits } from 'ethers';
import { useMemo } from 'react';
import AmountInput from 'react-currency-input-field';
import { tokenIcons } from '../../../data';
import './PoolTokenField.css';
import { CSPLToken } from '../../../models';
import { poolService } from '../../services/pool.service.ts';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';

type Props = {
  value: string;
  tokenAddress: NeonAddress;
  tokens: CSPLToken[];
  disabled?: boolean;
  loading?: boolean;
  setValue(token: NeonAddress, value: string): void;
};

export const PoolTokenField = (props: Props) => {
  const {
    value,
    tokenAddress,
    setValue,
    disabled = false,
    loading,
    tokens
  } = props;

  const { connection } = useConnection();
  const { publicKey } = useWallet();

  const token = useMemo(() => {
    const id = tokens.findIndex(i => i.address === tokenAddress);
    if (id > -1) {
      return tokens[id];
    }
  }, [tokenAddress, tokens]);

  const { data: balance } = poolService.tokenBalance(connection, publicKey!, token?.address_spl!);

  const tokenIcon = useMemo(() => {
    const symbol = token?.symbol?.toLowerCase();
    const icon = symbol && Object.prototype.hasOwnProperty.call(tokenIcons, symbol!) ? tokenIcons[symbol] : 'token.svg';
    return `/tokens/${icon}`;
  }, [token]);

  const tokenBalance = useMemo(() => {
    if (balance && token) {
      const { amount, decimals } = balance;
      return `Available: ${formatUnits(amount, decimals)} ${token?.symbol}`;
    }
    return `Available: 0.0 ${token?.symbol}`;
  }, [token, balance]);

  const maxAmount = useMemo(() => {
    return balance && balance.uiAmount ? balance.uiAmount : 0;
  }, [balance]);

  const handleInput = (amount: string | undefined): void => {
    if (setValue) {
      const b = Number(amount);
      const a = b < 0 ? '0' : b > Number(maxAmount) ? maxAmount?.toString() : amount;
      const c = a ? a : '';
      setValue(tokenAddress, c);
    }
  };

  return <label className="token-field">
    <div className="token-field-item icon">
      <div className={'flex flex-row gap-[6px] items-center'}>
        <div className="token-icon">
          <img src={tokenIcon} width="36px" height="36px" alt="" />
        </div>
        <div className={'flex flex-col gap-2 whitespace-nowrap'}>
          <span className="token-name">{token?.name}</span>
          <span className="token-symbol">{tokenBalance}</span>
        </div>
      </div>
    </div>
    <div className="token-field-item amount w-full relative">
      {loading && <div className="absolute right-[-18px] top-[9px] animate-spin">
        <img src="/assets/icons/loading.svg" width="15px" height="15px" alt="" />
      </div>}
      <AmountInput decimalsLimit={token?.decimals} onValueChange={handleInput}
                   value={value} placeholder="0.00" disabled={disabled}
                   className={`transition-all ${loading ? 'opacity-75' : ''}`}
                   intlConfig={{ locale: 'en-UA' }} />
    </div>
  </label>;
};

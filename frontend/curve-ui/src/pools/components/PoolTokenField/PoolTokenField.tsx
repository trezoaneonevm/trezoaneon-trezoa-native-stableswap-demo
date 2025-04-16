import { NeonAddress } from '@neonevm/solana-sign';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { useQuery } from '@tanstack/react-query';
import { PublicKey, TokenAmount } from '@solana/web3.js';
import { useMemo } from 'react';
import AmountInput from 'react-currency-input-field';
import { formatUnits } from 'ethers';
import { addresses, tokenIcons } from '../../../data';
import { getTokenBalance } from '../../../utils';
import { CSPLToken } from '../../../models';
import './PoolTokenField.css';

type Props = {
  value: string;
  tokenAddress: NeonAddress;
  disabled?: boolean;
  loading?: boolean;
  setValue(token: NeonAddress, value: string): void;
};

export const PoolTokenField = (props: Props) => {
  const { value, tokenAddress, setValue, disabled = false, loading } = props;
  const { connection } = useConnection();
  const { publicKey } = useWallet();

  const token = useMemo(() => {
    const { tokens } = addresses;
    const id = tokens.findIndex(i => i.address === tokenAddress);
    if (id > -1) {
      return tokens[id];
    }
  }, [tokenAddress]);

  const { data: solanaBalance } = useQuery<TokenAmount | undefined>({
    queryKey: [`balance.${tokenAddress}`, publicKey, token],
    queryFn: async ({ queryKey }) => {
      const [_, publicKey, token] = queryKey;
      return getTokenBalance(connection, publicKey as PublicKey, token as CSPLToken);
    },
    enabled: !!publicKey && !!token
  });

  const tokenIcon = useMemo(() => {
    const symbol = token?.symbol?.toLowerCase();
    const icon = symbol && Object.prototype.hasOwnProperty.call(tokenIcons, symbol!) ? tokenIcons[symbol] : 'token.svg';
    return `/tokens/${icon}`;
  }, [token]);

  const tokenBalance = useMemo(() => {
    if (solanaBalance) {
      return `Available: ${formatUnits(solanaBalance.amount, solanaBalance.decimals)} ${token?.symbol}`;
    }
    return `Available: 0.0 ${token?.symbol}`;
  }, [token, solanaBalance]);

  const handleInput = (amount: string | undefined): void => {
    if (setValue) {
      const b = Number(amount);
      const a = b < 0 ? '0' : b > solanaBalance?.uiAmount! ? solanaBalance?.uiAmountString : amount;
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

import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { useMemo, useState } from 'react';
import AmountInput from 'react-currency-input-field';
import { Big } from 'big.js';
import { tokenIcons } from '../../../data';
import { CSPLToken } from '../../../models';
import { poolService } from '../../services/pool.service';
import { TokensModal } from '../TokensModal/TokensModal';
import './TokenField.css';

interface FormDataField {
  token: CSPLToken | null;
  amount: string;
}

type Props = {
  data: FormDataField;
  type: 'from' | 'to';
  label: string;
  tokensList: CSPLToken[];
  excludedToken: FormDataField['token'];
  disabled?: boolean;
  loading?: boolean;
  setTokenData(type: 'from' | 'to', data: FormDataField): void;
};

export const TokenField = (props: Props) => {
  const {
    data, tokensList, type, excludedToken,
    label, setTokenData, disabled = false, loading
  } = props;
  const [openModal, setOpenModal] = useState(false);
  const { connection } = useConnection();
  const { publicKey } = useWallet();

  const token = useMemo<FormDataField['token']>(() => {
    return data.token;
  }, [data]);

  const { data: balance } = poolService.tokenBalance(connection, publicKey!, token?.address_spl!);

  const tokenIcon = useMemo(() => {
    const symbol = token?.symbol.toLowerCase();
    const icon = symbol && Object.prototype.hasOwnProperty.call(tokenIcons, symbol!) ? tokenIcons[symbol] : 'token.svg';
    return `/tokens/${icon}`;
  }, [token]);

  const tokenName = useMemo(() => {
    return token?.name ? token.name : '';
  }, [token]);

  const tokenBalance = useMemo(() => {
    if (balance) {
      const amount = balance?.uiAmount ?? 0;
      return amount ? amount : 0;
    }
    return 0;
  }, [balance]);

  const maxAmount = useMemo(() => {
    return tokenBalance;
  }, [tokenBalance]);

  const handleOpenModal = (): void => {
    setOpenModal(true);
  };

  const handleCloseModal = (token?: CSPLToken): void => {
    if (token) {
      const amount = data.amount ? new Big(new Big(data.amount).toFixed(token.decimals)).toString() : '';
      setTokenData(type, { amount, token });
    }
    setOpenModal(false);
  };

  const handleInput = (amount: string | undefined): void => {
    const b = Number(amount);
    const a = b < 0 ? '0' : maxAmount && b > maxAmount ? maxAmount.toString() : amount;
    const c = a ? a : '';
    setTokenData(type, { amount: c, token: data.token });
  };

  const handleWallet = async (): Promise<void> => {
  };

  return (
    <>
      <div className="form-label">
        <label>{label}</label>
        <div className="wallet-amount">
          <div className="button-back" onClick={handleWallet}>
            <img src="/assets/icons/wallet.svg" alt="" />
          </div>
          <span className="amount">{tokenBalance}</span>
        </div>
      </div>
      <div className="token-field">
        <div className="token-field-item icon">
          <button type="button" className="token-button" onClick={handleOpenModal}>
            <div className="token-icon">
              <img src={tokenIcon} width="36px" height="36px" alt="" />
            </div>
            <span className="token-name whitespace-nowrap">{tokenName}</span>
          </button>
        </div>
        <div className="token-field-item amount w-full relative">
          {loading && <div className="absolute right-[-18px] top-[9px] animate-spin">
            <img src="/assets/icons/loading.svg" width="15px" height="15px" alt="" />
          </div>}
          <AmountInput decimalsLimit={token?.decimals} onValueChange={handleInput}
                       value={data.amount} placeholder="0.00" disabled={disabled}
                       className={`transition-all ${loading ? 'opacity-75' : ''}`}
                       intlConfig={{ locale: 'en-UA' }} />
        </div>
      </div>
      <TokensModal excludedTokens={[excludedToken?.symbol!]} tokensList={tokensList}
                   openModal={openModal} closeModal={handleCloseModal} />
    </>
  );
};

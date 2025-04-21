import { NeonAddress } from '@neonevm/solana-sign';
import { MouseEvent, useMemo, useState } from 'react';
import { formatUnits } from 'ethers';
import { TokensModal } from '../TokensModal/TokensModal';
import { tokenIcons } from '../../../data';
import { CSPLToken, CTokenBalance } from '../../../models';
import './PoolTokenSelect.css';

type Props = {
  index: number;
  tokenAddress: NeonAddress;
  tokenAddresses: NeonAddress[];
  tokensList: CTokenBalance[];
  tokenSelect(index: number, token: CSPLToken): void;
  tokenDelete(index: number): void;
};

export const PoolTokenSelect = (props: Props) => {
  const { index, tokenAddress, tokenAddresses, tokensList, tokenSelect, tokenDelete } = props;
  const [openModal, setOpenModal] = useState(false);

  const token = useMemo<CSPLToken | undefined>(() => {
    const id = tokensList.findIndex(i => i.token.address === tokenAddress);
    if (id > -1) {
      return tokensList[id].token;
    }
    return undefined;
  }, [tokensList, tokenAddress]);

  const tokenIcon = useMemo(() => {
    const symbol = token?.symbol.toLowerCase();
    const icon = symbol && Object.prototype.hasOwnProperty.call(tokenIcons, symbol!) ? tokenIcons[symbol] : 'token.svg';
    return `/tokens/${icon}`;
  }, [token]);

  const tokenName = useMemo(() => {
    return token?.name;
  }, [token]);

  const tokenBalance = useMemo(() => {
    const id = tokensList.findIndex(i => i.token.address === tokenAddress);
    if (id > -1) {
      if (tokensList[id].balance) {
        const { amount, decimals } = tokensList[id].balance;
        return formatUnits(amount, decimals);
      }
    }
    return '';
  }, [tokensList, tokenAddress]);

  const handleOpenModal = (): void => {
    setOpenModal(true);
  };

  const handleTokenDelete = (e: MouseEvent): void => {
    e.stopPropagation();
    tokenDelete(index);
  };

  const handleCloseModal = (token?: CTokenBalance): void => {
    setOpenModal(false);
    if (token) {
      tokenSelect(index, token.token);
    }
  };

  return (
    <>
      <div className="pool-token-field">
        <button type="button" className="pool-token-button" onClick={handleOpenModal}>
          <div className="flex flex-row items-center gap-[8px]">
            <div className="token-icon">
              <img src={tokenIcon} width="36px" height="36px" alt={tokenName} />
            </div>
            <span className="token-name whitespace-nowrap">{tokenName}</span>
          </div>
          <div className="flex flex-row items-center gap-[8px]">
            <span className={'text-right'}>{tokenBalance}</span>
            <a className={'button-remove'} onClick={handleTokenDelete}>
              <img src="/assets/icons/delete.svg" alt="Delete" />
            </a>
          </div>
        </button>
      </div>
      <TokensModal excludedTokens={tokenAddresses} tokensList={tokensList} openModal={openModal}
                   closeModal={handleCloseModal} />
    </>
  );
};

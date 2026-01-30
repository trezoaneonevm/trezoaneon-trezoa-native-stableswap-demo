import { NeonAddress } from '@neonevm/trezoa-sign';
import { useConnection, useWallet } from '@trezoa/wallet-adapter-react';
import { formatUnits } from 'ethers';
import { MouseEvent, useMemo, useState } from 'react';
import { TokensModal } from '../TokensModal/TokensModal';
import { tokenIcons } from '../../../data';
import { CSPLToken } from '../../../models';
import { poolService } from '../../services/pool.service';
import './PoolTokenSelect.css';

type Props = {
  index: number;
  tokenAddress: NeonAddress;
  tokenAddresses: NeonAddress[];
  tokensList: CSPLToken[];
  tokenSelect(index: number, token: CSPLToken): void;
  tokenDelete(index: number): void;
};

export const PoolTokenSelect = (props: Props) => {
  const { index, tokenAddress, tokenAddresses, tokensList, tokenSelect, tokenDelete } = props;
  const { connection } = useConnection();
  const { publicKey } = useWallet();

  const [openModal, setOpenModal] = useState(false);

  const token = useMemo<CSPLToken | undefined>(() => {
    const id = tokensList.findIndex(i => i.address === tokenAddress);
    if (id > -1) {
      return tokensList[id];
    }
    return undefined;
  }, [tokensList, tokenAddress]);

  const { data: balance } = poolService.tokenBalance(connection, publicKey!, token?.address_spl!);

  const tokenIcon = useMemo(() => {
    const symbol = token?.symbol.toLowerCase();
    const icon = symbol && Object.prototype.hasOwnProperty.call(tokenIcons, symbol!) ? tokenIcons[symbol] : 'token.svg';
    return `/tokens/${icon}`;
  }, [token]);

  const tokenName = useMemo(() => {
    return token?.name;
  }, [token]);

  const tokenBalance = useMemo(() => {
    if (balance) {
      const { amount, decimals } = balance;
      return formatUnits(amount, decimals);
    }
    return '';
  }, [balance]);

  const handleOpenModal = (): void => {
    setOpenModal(true);
  };

  const handleTokenDelete = (e: MouseEvent): void => {
    e.stopPropagation();
    tokenDelete(index);
  };

  const handleCloseModal = (token?: CSPLToken): void => {
    setOpenModal(false);
    if (token) {
      tokenSelect(index, token);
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

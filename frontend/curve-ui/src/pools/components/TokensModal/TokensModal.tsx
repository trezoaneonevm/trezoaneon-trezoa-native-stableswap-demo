import { useMemo } from 'react';
import ReactModal from 'react-modal';
import { CSPLToken } from '../../../models';
import TokenItem from '../TokenItem/TokenItem';
import './TokensModal.css';

ReactModal.setAppElement('#root');

interface Props {
  openModal: boolean;
  tokensList: CSPLToken[];
  excludedTokens: string[];

  closeModal(t?: any): void;
}

export const EXCLUDED_TOKENS = [`So11111111111111111111111111111111111111112`];
export const AMOUNT_AIRDROP = 300;
export const AMOUNT_REQUEST = 100;
export const AMOUNT_SOL_AIRDROP = 0.5;
export const AMOUNT_SOL_REQUEST = 0.1;

export function TokensModal(props: Props) {
  const { openModal, closeModal, tokensList, excludedTokens } = props;

  const tokenSelect = (token: CSPLToken): void => {
    closeModal(token);
  };

  const handleCloseModal = (): void => {
    closeModal();
  };

  const tokens = useMemo<CSPLToken[]>(() => {
    return tokensList.filter(t => !excludedTokens.includes(t.address) && !excludedTokens.includes(t.symbol));
  }, [tokensList, excludedTokens]);

  return <>
    <ReactModal isOpen={openModal} onRequestClose={handleCloseModal}
                className="Modal"
                overlayClassName="Overlay"
                contentLabel="Tokens list">
      <div className="tokens-modal">
        <div className="tokens-header">
          <h3>Select token</h3>
          <button className="button-close" type="button" onClick={handleCloseModal}>
            <img src="/assets/icons/close.svg" alt="Close" />
          </button>
        </div>
        <div className="tokens-content">
          {tokens.map(((token, key) =>
            <TokenItem key={key} token={token} tokenSelect={tokenSelect} />))}
          {tokens.length === 0 &&
            <div className={'flex flex-row items-center justify-center text-[#666] h-[48px]'}>
              No tokens for select
            </div>}
        </div>
      </div>
    </ReactModal>
  </>;
}

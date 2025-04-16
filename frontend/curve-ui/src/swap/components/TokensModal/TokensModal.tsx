import { useMemo } from 'react';
import { Transaction } from '@solana/web3.js';
import ReactModal from 'react-modal';
import bs58 from 'bs58';
import { tokenAirdropTransaction } from '../../../api';
import { useProxyConnection } from '../../../wallet/ProxyConnection';
import { PROXY_ENV } from '../../../environments';
import { CSPLToken, CTokenBalance } from '../../../models';
import TokenItem from '../TokenItem/TokenItem';
import './TokensModal.css';

ReactModal.setAppElement('#root');

interface Props {
  openModal: boolean;
  tokensList: CTokenBalance[];
  excludedTokens: string[];

  closeModal(t?: any): void;

  updateTokenBalance?(token: CSPLToken): Promise<void>;
}

export const EXCLUDED_TOKENS = [`So11111111111111111111111111111111111111112`];
export const AMOUNT_AIRDROP = 20;
export const AMOUNT_REQUEST = 10;
export const AMOUNT_SOL_AIRDROP = 0.5;
export const AMOUNT_SOL_REQUEST = 0.1;

export function TokensModal(props: Props) {
  const { openModal, closeModal, tokensList, excludedTokens, updateTokenBalance } = props;
  const { solanaUser, sendTransaction } = useProxyConnection();

  const tokenSelect = (token: CTokenBalance): void => {
    closeModal(token);
  };

  const tokenAirdrop = async ({ token }: CTokenBalance): Promise<any> => {
    const amount = EXCLUDED_TOKENS.includes(token.address_spl) ? AMOUNT_SOL_REQUEST : AMOUNT_REQUEST;
    const {
      transaction,
      message,
      payload
    } = await tokenAirdropTransaction(solanaUser.publicKey, token, PROXY_ENV, amount);
    if (transaction) {
      const recoveredTransaction = Transaction.from(bs58.decode(transaction));
      await sendTransaction(recoveredTransaction);
      if (updateTokenBalance) {
        await updateTokenBalance(token);
      }
    }
    return { transaction, message, payload };
  };

  const handleCloseModal = (): void => {
    closeModal();
  };

  const tokens = useMemo<CTokenBalance[]>(() => {
    return tokensList.filter(t => !excludedTokens.includes(t.token.address) && !excludedTokens.includes(t.token.symbol));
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
            <TokenItem token={token} tokenSelect={tokenSelect} tokenAirdrop={tokenAirdrop}
                       key={key} />))}
          {tokens.length === 0 &&
            <div className={'flex flex-row items-center justify-center text-[#666] h-[48px]'}>
              No tokens for select
            </div>}
        </div>
      </div>
    </ReactModal>
  </>;
}

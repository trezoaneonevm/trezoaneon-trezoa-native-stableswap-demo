import { ChangeEvent, FC, useEffect, useMemo, useState } from 'react';
import { PreparatorySolanaTransaction, TransactionData } from '@neonevm/solana-sign';
import { CSPLToken, FormState, StableSwapPoolFormData, SwapTokensResponse } from '../../../models';
import { PoolTokenSelect } from '../PoolTokenSelect/PoolTokenSelect';
import { useProxyConnection } from '../../../wallet/ProxyConnection';
import { FormStateProcessing } from '../FormStateProcessing/FormStateProcessing';
import { poolService } from '../../services/pool.service';
import '../../../styles/forms.css';
import './PoolForm.css';

export interface StableSwapPoolFormProps {
  dataMethod(data: StableSwapPoolFormData): TransactionData[];
}

export const PoolForm: FC<StableSwapPoolFormProps> = ({ dataMethod }) => {
  const { solanaUser, proxyApi } = useProxyConnection();
  const [formData, setFormData] = useState<StableSwapPoolFormData>({
    name: '',
    symbol: '',
    tokens: [],
    amplification: 10,
    fee: 0.01,
    offpeg_fee_multiplier: 2,
    ma_exp_time: 866,
    implementation_idx: 0
  });

  const { data: addresses } = poolService.addresses();

  const tokensList = useMemo<CSPLToken[]>(() => {
    if (addresses) {
      return addresses.tokens;
    }
    return [];
  }, [addresses]);

  const isValidForm = useMemo<boolean>(() => {
    const { name, symbol, tokens, amplification, fee } = formData;
    return !solanaUser || name.length <= 3 || symbol.length <= 2 || tokens.length < 2 || amplification <= 0 || fee <= 0;
  }, [formData, solanaUser]);

  const addToken = () => {
    const token = tokensList.find(t => !formData.tokens.includes(t.address));
    if (token) {
      setFormData({ ...formData, tokens: [...formData.tokens, token.address] });
    }
  };

  const tokenSelect = (index: number, token: CSPLToken): void => {
    const { tokens } = formData;
    tokens[index] = token.address;
    setFormData({ ...formData, tokens: [...tokens] });
  };

  const tokenDelete = (index: number): void => {
    const { tokens } = formData;
    tokens.splice(index, 1);
    setFormData({ ...formData, tokens: [...tokens] });
  };

  const handleFormField = (e: ChangeEvent<HTMLInputElement>, field: keyof StableSwapPoolFormData) => {
    const value = e.target.value;
    setFormData({ ...formData, [field]: value });
  };

  const handleNumberChange = (e: ChangeEvent<HTMLInputElement>, field: keyof StableSwapPoolFormData) => {
    const value = parseFloat(e.target.value) || 0;
    setFormData({ ...formData, [field]: value });
  };

  const createPoolMethod = async (nonce: number): Promise<SwapTokensResponse> => {
    const formDataFee = formData.fee;
    const fee = formDataFee * 1e8;
    const transactionsData = dataMethod({ ...formData, fee });
    const preparatorySolanaTransactions: PreparatorySolanaTransaction[] = [];
    const transactionGas = await proxyApi.estimateScheduledTransactionGas({
      solanaPayer: solanaUser.publicKey,
      transactions: transactionsData,
      preparatorySolanaTransactions
    });

    return proxyApi.createMultipleTransaction({
      nonce,
      transactionsData,
      transactionGas
    });
  };

  const formStates = useMemo<FormState[]>(() => {
    return [{
      id: 0,
      title: `Create ${formData.name} Pool`,
      status: `NotStarted`,
      signature: ``,
      isCompleted: false,
      method: createPoolMethod,
      data: undefined
    }];
  }, [formData]);

  useEffect(() => {
    if (tokensList.length > 0) {
      const [one, two] = tokensList;
      setFormData({ ...formData, ['tokens']: [one.address, two.address] });
    }
  }, [tokensList]);

  return <div className="flex flex-col gap-[10px]">
    <div className="form-group flex flex-row gap-[10px]">
      <div className="form-field w-2/3">
        <label className="form-label" htmlFor="name">Pool name</label>
        <input className="form-input" type="text" id="name" value={formData.name}
               onChange={(e) => handleFormField(e, 'name')}
               required autoComplete={'off'} placeholder={'Pool name'} />
      </div>
      <div className="form-field w-1/3">
        <label className="form-label" htmlFor="symbol">Pool symbol</label>
        <input className="form-input" type="text" id="symbol" value={formData.symbol}
               onChange={(e) => handleFormField(e, 'symbol')}
               required autoComplete={'off'} placeholder={'Pool symbol'} />
      </div>
    </div>
    <div className="form-group">
      <div className="form-field">
        <div className={'flex flex-row items-center justify-between'}>
          <label className="form-label">
            <span>Pool tokens</span>
          </label>
          <button type="button" onClick={addToken} className="button-small">Add Token</button>
        </div>
        {formData.tokens.map((token, index) => (
          <PoolTokenSelect key={index} tokenAddress={token} tokenAddresses={formData.tokens}
                           index={index}
                           tokensList={tokensList} tokenSelect={tokenSelect}
                           tokenDelete={tokenDelete} />
        ))}
        {formData.tokens.length === 0 &&
          <div className={'flex flex-row items-center justify-center text-[#666] h-[44px]'}>
            No selected tokens
          </div>}
      </div>
    </div>
    <div className="form-group flex flex-col gap-[16px]">
      <div className="form-field">
        <label className="form-label" htmlFor="amplification">Amplification Parameter (A):
          <span className="hint">(typically 10-100 for stable pools)</span>
        </label>
        <input className="form-input" type="number" id="amplification"
               value={formData.amplification}
               onChange={(e) => handleNumberChange(e, 'amplification')}
               min="10" max="100" step="1" required />
      </div>
      <div className="form-field">
        <label className="form-label" htmlFor="fee">Fee (%):<span className="hint">(e.g., 0.04 for 0.04%)</span>
        </label>
        <input className="form-input" type="number" id="fee" value={formData.fee}
               onChange={(e) => handleNumberChange(e, 'fee')}
               min="0.01" max="0.1" step="0.01" required />
      </div>
    </div>
    <FormStateProcessing isValidForm={isValidForm} formStates={formStates}
                         textSubmit={'Create Pool'} />
  </div>;
};

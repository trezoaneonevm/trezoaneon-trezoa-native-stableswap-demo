import { ChangeEvent, FC, useEffect, useMemo, useState } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { useQuery } from '@tanstack/react-query';
import { EstimateScheduledTransaction, PreparatorySolanaTransaction } from '@neonevm/solana-sign';
import {
  CreatePoolParams,
  CSPLToken,
  CTokenBalance,
  FormState,
  StableSwapPoolFormData,
  SwapTokensResponse,
  TransactionGas
} from '../../../models';
import { addresses } from '../../../data';
import { getTokenBalance } from '../../../utils';
import { PoolTokenSelect } from '../PoolTokenSelect/PoolTokenSelect';
import { useProxyConnection } from '../../../wallet/ProxyConnection';
import { estimateScheduledGas } from '../../../api';
import '../../../styles/forms.css';
import './PoolForm.css';
import { FormStateProcessing } from '../FormStateProcessing/FormStateProcessing.tsx';

export interface StableSwapPoolFormProps {
  dataMethod(data: StableSwapPoolFormData): Promise<EstimateScheduledTransaction[]>;

  createMethod(params: CreatePoolParams, transactionData: EstimateScheduledTransaction[], transactionGas: TransactionGas): Promise<SwapTokensResponse>;
}

export const PoolForm: FC<StableSwapPoolFormProps> = ({ dataMethod, createMethod }) => {
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const {
    solanaUser,
    proxyApi,
    neonEvmProgram,
    chainId
  } = useProxyConnection();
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

  const getBalance = async (): Promise<CTokenBalance[]> => {
    const tokens: CTokenBalance[] = [];
    for (const token of tokensList) {
      const cTokenBalance: CTokenBalance = { token, balance: undefined };
      cTokenBalance.balance = await getTokenBalance(connection, publicKey!, token);
      tokens.push(cTokenBalance);
    }
    return tokens;
  };

  const tokensList = useMemo<CSPLToken[]>(() => {
    if (addresses) {
      return addresses.tokens;
    }
    return [];
  }, [addresses]);

  const { data: tokenBalanceList } = useQuery<CTokenBalance[]>({
    queryKey: [`tokenBalanceList`, tokensList],
    queryFn: () => getBalance(),
    initialData: []
  });

  const isValidForm = useMemo<boolean>(() => {
    const { name, symbol, tokens, amplification, fee } = formData;
    return name.length <= 3 || symbol.length <= 2 || tokens.length < 2 || amplification <= 0 || fee <= 0;
  }, [formData]);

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
    const params: CreatePoolParams = {
      nonce,
      neonEvmProgram,
      solanaUser,
      chainId
    };
    const formDataFee = formData.fee;
    const fee = formDataFee * 1e8;
    const transactions = await dataMethod({ ...formData, fee });
    const preparatorySolanaTransactions: PreparatorySolanaTransaction[] = [];
    const transactionGas = await estimateScheduledGas(proxyApi, {
      scheduledSolanaPayer: solanaUser.publicKey.toBase58(),
      transactions,
      preparatorySolanaTransactions
    });
    const method = (params: CreatePoolParams) => createMethod(params, transactions, transactionGas);
    return method({ ...params, transactionGas });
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
    if (tokenBalanceList.length > 0) {
      const [one, two] = tokenBalanceList;
      setFormData({ ...formData, ['tokens']: [one.token.address, two.token.address] });
    }
  }, [tokenBalanceList]);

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
                           tokensList={tokenBalanceList} tokenSelect={tokenSelect}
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
    <FormStateProcessing isValidForm={isValidForm} formStates={formStates} textSubmit={'Create Pool'} />
  </div>;
};

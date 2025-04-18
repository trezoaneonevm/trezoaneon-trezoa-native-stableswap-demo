import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { Connection, PublicKey, TransactionInstruction } from '@solana/web3.js';
import {
  delay,
  EstimateScheduledTransaction,
  log,
  NeonAddress,
  PreparatorySolanaTransaction,
  prepareSolanaInstruction,
  SolanaNeonAccount
} from '@neonevm/solana-sign';
import { SPLToken } from '@neonevm/token-transfer-core';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { Contract } from 'ethers';
import { useParams } from 'react-router';
import { Big } from 'big.js';
import { PROXY_ENV } from '../../../environments';
import {
  CSPLToken,
  CTokenBalance,
  FormState,
  SwapTokenCommonData,
  SwapTokenData,
  SwapTokensResponse,
  TransactionGas
} from '../../../models';
import { useProxyConnection } from '../../../wallet/ProxyConnection';
import { addresses, curveStableSwapFactoryAbi, curveStableSwapPoolAbi } from '../../../data';
import { estimateScheduledGas, estimateStableSwapAmount, getPoolCoins } from '../../../api';
import { getTokenBalance } from '../../../utils';
import { TokenField } from '../TokenField/TokenField';
import './SwapForm.css';
import {
  FormStateProcessing
} from '../../../pools/components/FormStateProcessing/FormStateProcessing';
import { poolService } from '../../../pools/services/pool.service';

interface FormData {
  from: { token: string, amount: string },
  to: { token: string, amount: string },
}

const MAX_AMOUNT = PROXY_ENV === 'devnet' ? 10 : 20;

interface Props {
  tokensList: CSPLToken[];

  dataMethod(params: SwapTokenData): Promise<EstimateScheduledTransaction[]>;

  approveMethod(connection: Connection, solanaUser: SolanaNeonAccount, neonEvmProgram: PublicKey, token: CSPLToken, amount: string): Promise<TransactionInstruction | null>;

  swapMethod(params: SwapTokenData, transactionData: EstimateScheduledTransaction[], transactionGas: TransactionGas, instructions: TransactionInstruction[]): Promise<SwapTokensResponse>;
}

export const SwapForm = (props: Props) => {
  const { tokensList, dataMethod, approveMethod, swapMethod } = props;
  const { connected, publicKey } = useWallet();
  const [tokenBalanceList, setTokenBalanceList] = useState<CTokenBalance[]>([]);
  const { poolAddress } = useParams();
  const { connection } = useConnection();
  const { stableSwapFactory } = addresses.contracts;

  const {
    solanaUser,
    proxyApi,
    chainId,
    neonEvmProgram,
    provider
  } = useProxyConnection();

  const {
    data: poolInfo,
    refetch: poolInfoUpdate
  } = poolService.poolInfo(provider, stableSwapFactory, poolAddress!);

  const stableSwapFactoryContract = useMemo(() => {
    return new Contract(stableSwapFactory, curveStableSwapFactoryAbi, provider);
  }, [provider]);

  const stableSwapPoolContract = useMemo(() => {
    const { stableSwapPool } = addresses.contracts;
    return new Contract(stableSwapPool, curveStableSwapPoolAbi, provider);
  }, [provider]);

  const { data: poolTokens } = useQuery<NeonAddress[]>({
    queryKey: [`poolTokens`],
    queryFn: () => {
      const { stableSwapPool } = addresses.contracts;
      return getPoolCoins(stableSwapFactoryContract, stableSwapPool);
    },
    initialData: []
  });

  const [fieldLoading, setFieldLoading] = useState<boolean>(false);
  const [balanceLoading, setBalanceLoading] = useState<boolean>(false);

  const [formData, setFormData] = useState<FormData>({
    from: { token: '', amount: '' },
    to: { token: '', amount: '' }
  });

  const formValidation = useMemo((): boolean => {
    const { from, to } = formData;
    const tokenFrom = tokenBalanceList.find(t => t.token.symbol === formData.from.token)!;
    const a = Number(from.amount);
    const b = Number(to.amount);
    const c = [NaN, 0];
    return !from.amount || !to.amount || c.includes(a) || c.includes(b) || !tokenFrom?.balance?.amount ||
      Number(from.amount) > Number(tokenFrom?.balance?.uiAmount);
  }, [formData, tokenBalanceList]);

  const tokenFromTo = useMemo<CSPLToken[]>(() => {
    const tokenFrom = tokensList.find(t => t.symbol === formData.from.token)!;
    const tokenTo = tokensList.find(t => t.symbol === formData.to.token)!;
    return [tokenFrom, tokenTo];
  }, [formData.from.token, formData.to.token, tokensList, tokensList.length]);

  const buttonText = useMemo((): string => {
    const { from, to } = formData;
    if (from.amount?.length === 0 || to.amount?.length === 0) {
      return `Enter an amount`;
    }
    return `Swap`;
  }, [formData, connected]);

  const formDisabled = useMemo<boolean>(() => {
    return !publicKey || formValidation || fieldLoading;
  }, [formValidation, publicKey, fieldLoading]);

  const swapTokens = async (nonce: number): Promise<SwapTokensResponse> => {
    const [tokenFrom, tokenTo] = tokenFromTo;
    const amountFrom = Number(formData.from.amount);
    const amountTo = Number(formData.to.amount);
    const { stableSwapFactory, stableSwapPool, erc20ForSPLFactory } = addresses.contracts;
    const params: SwapTokenData = {
      nonce,
      proxyApi,
      provider,
      connection,
      solanaUser,
      neonEvmProgram,
      tokenFrom,
      tokenTo,
      amountFrom,
      amountTo,
      stableSwapPool,
      stableSwapFactory,
      erc20ForSPLFactory,
      stableSwapPoolContract,
      stableSwapFactoryContract,
      poolTokens,
      chainId
    };
    const transactions = await dataMethod(params);
    const approveInstruction = await approveMethod(connection, solanaUser, neonEvmProgram, tokenFrom, amountFrom.toString());
    const preparatorySolanaTransactions: PreparatorySolanaTransaction[] = [];
    const instructions: TransactionInstruction[] = [];
    if (approveInstruction) {
      preparatorySolanaTransactions.push({
        instructions: [prepareSolanaInstruction(approveInstruction!)]
      });
      instructions.push(approveInstruction);
    }
    const transactionGas = await estimateScheduledGas(proxyApi, {
      scheduledSolanaPayer: solanaUser.publicKey.toBase58(),
      transactions,
      preparatorySolanaTransactions
    });
    const method = (params: SwapTokenCommonData) => swapMethod(params, transactions, transactionGas, instructions);
    return method({ ...params, transactionGas });
  };

  const handleSwitch = () => {
    const { from, to } = formData;
    // note: potential bug
    if (Number(to.amount) > MAX_AMOUNT) {
      to.amount = MAX_AMOUNT.toString();
    }
    setFormData({ from: to, to: from });
  };

  const handleTokenData = (type: 'from' | 'to', value: {
    token: string;
    amount: string;
  }): void => {
    setFormData(prevData => {
      return ({ ...prevData, [type]: value });
    });
  };

  const getBalance = async (): Promise<void> => {
    const tokens: CTokenBalance[] = [];
    for (const token of tokensList) {
      const cTokenBalance: CTokenBalance = { token, balance: undefined };
      cTokenBalance.balance = await getTokenBalance(connection, publicKey!, token);
      tokens.push(cTokenBalance);
    }
    setTokenBalanceList(() => tokens);
  };

  const updateTokenBalance = async (token: SPLToken): Promise<void> => {
    const id = tokenBalanceList.findIndex(i => i.token.address === token.address);
    setBalanceLoading(true);
    if (id > -1) {
      const cTokenBalance = tokenBalanceList[id];
      cTokenBalance.balance = await getTokenBalance(connection, publicKey!, token);
    }
    setTokenBalanceList(() => tokenBalanceList);
    setBalanceLoading(false);
  };

  const formStates = useMemo<FormState[]>(() => {
    return [{
      id: 0,
      title: `Swap tokens from ${poolInfo?.pool.name} Pool`,
      status: `NotStarted`,
      signature: ``,
      isCompleted: false,
      method: swapTokens,
      data: undefined
    }];
  }, [poolInfo]);

  useEffect(() => {
    if (tokensList.length > 0) {
      setFormData(prevState => {
        const [one, two] = tokensList;
        prevState.from.token = one.symbol;
        prevState.to.token = two.symbol;
        return prevState;
      });
    }
  }, [tokensList]);

  useEffect(() => {
    getBalance().catch(log);
  }, [publicKey]);

  useEffect(() => {
    if (!connected) {
      setFormData(prevState => {
        prevState.from.amount = '';
        prevState.to.amount = '';
        return prevState;
      });
    }
  }, [connected]);

  useEffect(() => {
    const amountFrom = formData.from.amount;
    const [tokenFrom, tokenTo] = tokenFromTo;
    if (poolTokens?.length > 0 && amountFrom && Number(amountFrom) > 0) {
      setFieldLoading(true);
      estimateStableSwapAmount(stableSwapPoolContract, poolTokens, tokenFrom, tokenTo, amountFrom).then(balance => {
        const amount = new Big(balance.toString()).div(new Big(10).pow(tokenTo.decimals)).toString();
        handleTokenData('to', { token: formData.to.token, amount });
      }).then(() => delay(300)).then(() => {
        setFieldLoading(false);
      });
    } else {
      handleTokenData('to', { token: formData.to.token, amount: '' });
    }
  }, [formData.from.amount, tokenFromTo, provider, poolTokens]);

  const refresh = async () => {
    await delay(1e3);
    poolInfoUpdate();
  };

  return (
    <>
      <div className="form-group">
        <div className="form-field">
          <TokenField data={formData.from} tokensList={tokenBalanceList}
                      excludedToken={formData.to.token}
                      setTokenData={handleTokenData}
                      updateTokenBalance={updateTokenBalance}
                      maxAmount={MAX_AMOUNT}
                      loading={balanceLoading}
                      label="From" type="from" />
        </div>
        <div className="form-divider">
          <button className="switch-tokens" type={'button'} onClick={handleSwitch}
                  disabled={fieldLoading}>
            <img src="/assets/icons/switch.svg" alt="Switch" />
          </button>
        </div>
        <div className="form-field">
          <TokenField data={formData.to} tokensList={tokenBalanceList}
                      excludedToken={formData.from.token}
                      setTokenData={handleTokenData}
                      updateTokenBalance={updateTokenBalance}
                      maxAmount={MAX_AMOUNT}
                      loading={fieldLoading || balanceLoading}
                      disabled={true}
                      label="To" type="to" />
        </div>
      </div>
      <FormStateProcessing isValidForm={formDisabled} formStates={formStates} refresh={refresh}
                           textSubmit={buttonText} />
    </>
  );
};

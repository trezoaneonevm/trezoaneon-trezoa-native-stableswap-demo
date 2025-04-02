import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { getAssociatedTokenAddressSync } from '@solana/spl-token';
import { Connection, PublicKey, TokenAmount, TransactionInstruction } from '@solana/web3.js';
import {
  delay,
  EstimateScheduledTransaction,
  log,
  logJson,
  NeonAddress,
  PreparatorySolanaTransaction,
  prepareSolanaInstruction,
  ScheduledTransactionStatus,
  SolanaNeonAccount
} from '@neonevm/solana-sign';
import { SPLToken } from '@neonevm/token-transfer-core';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Contract } from 'ethers';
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
import { SwapState } from '../SwapState/SwapState';
import { TokenField } from '../TokenField/TokenField';
import './SwapForm.css';

interface FormData {
  from: { token: string, amount: string },
  to: { token: string, amount: string },
}

const DURATION = 3e5;
const DELAY = 1e3;
const MAX_AMOUNT = PROXY_ENV === 'devnet' ? 10 : 20;

interface Props {
  tokensList: CSPLToken[];

  dataMethod(params: SwapTokenData): Promise<EstimateScheduledTransaction[]>;

  approveMethod(connection: Connection, solanaUser: SolanaNeonAccount, neonEvmProgram: PublicKey, token: CSPLToken, amount: number): Promise<TransactionInstruction | null>;

  swapMethod(params: SwapTokenData, transactionData: EstimateScheduledTransaction[], transactionGas: TransactionGas, instructions: TransactionInstruction[]): Promise<SwapTokensResponse>;
}

export const SwapForm = (props: Props) => {
  const { tokensList, dataMethod, approveMethod, swapMethod } = props;
  const { connected, publicKey } = useWallet();
  const [tokenBalanceList, setTokenBalanceList] = useState<CTokenBalance[]>([]);
  const { connection } = useConnection();
  const {
    solanaUser,
    proxyApi,
    chainId,
    neonEvmProgram,
    sendTransaction,
    provider
  } = useProxyConnection();

  const stableSwapFactoryContract = useMemo(() => {
    const { stableSwapFactory } = addresses.contracts;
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

  const [loading, setLoading] = useState<boolean>(false);
  const [transactionStates, setTransactionStates] = useState<FormState[]>([]);
  const transactionsRef = useRef<FormState[]>([]);
  const [error, setError] = useState<string>(``);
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
    if (!connected) {
      return `Connect wallet`;
    }
    if (from.amount?.length === 0 || to.amount?.length === 0) {
      return `Enter an amount`;
    }
    if (loading) {
      return `Wait...`;
    }
    return `Swap`;
  }, [formData, connected, loading]);

  const formDisabled = useMemo<boolean>(() => {
    return !publicKey || formValidation || loading || fieldLoading;
  }, [formValidation, loading, publicKey, fieldLoading]);

  const changeTransactionStates = (state: FormState): void => {
    setTransactionStates(prev => prev.map(st => {
      if (st.id === state.id) {
        return state;
      }
      return st;
    }));
  };

  const addTransactionStates = (states: FormState[]): void => {
    setTransactionStates(_ => states);
  };

  const resetTransactionStates = (): void => {
    setTransactionStates(_ => []);
  };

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
    const approveInstruction = await approveMethod(connection, solanaUser, neonEvmProgram, tokenFrom, amountFrom);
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

  const cancelTransaction = async (_: ScheduledTransactionStatus) => {
    const { result } = await proxyApi.getPendingTransactions(solanaUser.publicKey);
    log(result);
  };

  const executeTransactionState = async (state: FormState): Promise<void> => {
    try {
      setLoading(true);
      setError('');
      const nonce = Number(await proxyApi.getTransactionCount(solanaUser.neonWallet));
      const { scheduledTransaction, transactions } = await state.method(nonce);
      changeTransactionStates(state);
      if (scheduledTransaction.instructions.length > 0) {
        const signature = await sendTransaction(scheduledTransaction, 'confirmed', { skipPreflight: false });
        if (signature) {
          state.status = transactions.length === 0 ? 'Success' : 'NotStarted';
          state.signature = signature;
          changeTransactionStates(state);
        }
      } else {
        state.status = 'Success';
      }

      if (transactions.length > 0) {
        const results = [];
        for (const transaction of transactions) {
          results.push(proxyApi.sendRawScheduledTransaction(`0x${transaction.serialize()}`));
        }
        const resultsHash = await Promise.all(results);
        logJson(resultsHash);

        const start = Date.now();
        while (DURATION > Date.now() - start) {
          const { result } = await proxyApi.getScheduledTreeAccount(solanaUser.neonWallet, nonce);
          if (result) {
            state.data = result;
            state.status = result.activeStatus;
            state.isCompleted = result.transactions.every(i => i.status === 'Success');
            changeTransactionStates(state);
            if (['Success', 'Empty', 'Failed', 'Skipped'].includes(result.activeStatus)) {
              break;
            }
          } else {
            break;
          }
          await delay(DELAY);
        }
      }
    } catch (e: any) {
      state.status = 'Failed';
      log(e.message);
      setError(e.message);
      setLoading(false);
    }
  };

  const executeTransactionsStates = async (transactionStates: FormState[]): Promise<void> => {
    for (let i = 0; i < transactionStates.length; i++) {
      const state = transactionStates[i];
      if (i > 0 && ['Failed', 'Skipped', 'NoStarted'].includes(transactionStates[i - 1].status)) {
        break;
      } else {
        log(`Run transaction ${state.title}`);
        await executeTransactionState(state);
        await delay(1e3);
      }
    }
  };

  const handleSubmit = async () => {
    try {
      const swapTokensState: FormState = {
        id: 0,
        title: `Swap tokens`,
        status: `NotStarted`,
        signature: ``,
        isCompleted: false,
        method: swapTokens,
        data: undefined
      };
      transactionsRef.current = [/*approveState, */swapTokensState];
      addTransactionStates(transactionsRef.current);
      await executeTransactionsStates(transactionsRef.current);
      setLoading(false);
    } catch (e: any) {
      log(e.message);
      if (transactionsRef.current.some(i => !i.data)) {
        transactionsRef.current = [];
        addTransactionStates(transactionsRef.current);
      }
      setLoading(false);
    }
  };

  const handleSwitch = () => {
    const { from, to } = formData;
    // note: potential bug
    if (Number(to.amount) > MAX_AMOUNT) {
      to.amount = MAX_AMOUNT.toString();
    }
    setFormData({ from: to, to: from });
    setError('');
    resetTransactionStates();
  };

  const handleTokenData = (type: 'from' | 'to', value: {
    token: string;
    amount: string;
  }): void => {
    setFormData(prevData => {
      if (prevData[type].token !== value.token || prevData[type].amount !== value.amount) {
        setError('');
        resetTransactionStates();
      }
      return ({ ...prevData, [type]: value });
    });
  };

  const getTokenBalance = async (token: CSPLToken): Promise<TokenAmount | undefined> => {
    if (publicKey) {
      try {
        const tokenMint = new PublicKey(token.address_spl);
        const tokenAddress = getAssociatedTokenAddressSync(tokenMint, publicKey);
        const { value: balance } = await connection.getTokenAccountBalance(tokenAddress);
        return balance;
      } catch (e: any) {
        log(e?.message);
      }
    }
    return undefined;
  };

  const getBalance = async (): Promise<void> => {
    const tokens: CTokenBalance[] = [];
    for (const token of tokensList) {
      const cTokenBalance: CTokenBalance = { token, balance: undefined };
      cTokenBalance.balance = await getTokenBalance(token);
      tokens.push(cTokenBalance);
    }
    setTokenBalanceList(() => tokens);
  };

  const updateTokenBalance = async (token: SPLToken): Promise<void> => {
    const id = tokenBalanceList.findIndex(i => i.token.address === token.address);
    setBalanceLoading(true);
    if (id > -1) {
      const cTokenBalance = tokenBalanceList[id];
      cTokenBalance.balance = await getTokenBalance(token);
    }
    setTokenBalanceList(() => tokenBalanceList);
    setBalanceLoading(false);
  };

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
  }, [publicKey, loading]);

  useEffect(() => {
    if (!connected) {
      resetTransactionStates();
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
      {transactionStates.length > 0 && <div className="form-group">
        <div className="form-field">
          {transactionStates.map((state, key) => {
            return <SwapState key={key} formState={state} loading={loading}
                              executeState={executeTransactionState}
                              setLoading={setLoading}
                              transactionCancel={cancelTransaction} />;
          })}
        </div>
      </div>}
      {error.length > 0 && <div className="form-error">{error}</div>}
      <div className="form-group">
        <div className="form-field">
          <button className="form-button" onClick={handleSubmit} disabled={formDisabled}>
            {buttonText}
          </button>
        </div>
      </div>
    </>
  );
};

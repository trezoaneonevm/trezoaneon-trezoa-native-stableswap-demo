import { useEffect, useMemo, useRef, useState } from 'react';
import { delay, log, logJson } from '@neonevm/solana-sign';
import { useWallet } from '@solana/wallet-adapter-react';
import { useProxyConnection } from '../../../wallet/ProxyConnection';
import { FormState } from '../../../models';
import { FormError } from '../FormError/FormError.tsx';
import { SwapState } from '../SwapState/SwapState.tsx';

const DURATION = 3e5;
const DELAY = 1e3;

interface Props {
  textSubmit: string;
  isValidForm: boolean;
  formStates: FormState[];

  refresh?(): Promise<any>;

  reset?(): Promise<any>;
}

export function FormStateProcessing(props: Props) {
  const { textSubmit, isValidForm, formStates, refresh, reset } = props;
  const { solanaUser, proxyApi, sendTransaction } = useProxyConnection();
  const { publicKey } = useWallet();
  const [transactionStates, setTransactionStates] = useState<FormState[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);
  const transactionsRef = useRef<FormState[]>([]);

  const formTextSubmit = useMemo<string>(() => {
    if (!publicKey) {
      return `Connect wallet`;
    }
    if (loading) {
      return `Wait...`;
    }
    return textSubmit;
  }, [publicKey, textSubmit]);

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

  const executeTransactionState = async (state: FormState): Promise<void> => {
    try {
      setLoading(true);
      setError(null);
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
      setError(e);
      console.error(e);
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
      transactionsRef.current = formStates;
      addTransactionStates(transactionsRef.current);
      await executeTransactionsStates(transactionsRef.current);
      if (refresh) {
        await refresh();
      }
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

  useEffect(() => {
    if (reset) {
      reset().then(_ => {
        setError(null);
        setTransactionStates([]);
      });
    }
  }, []);

  useEffect(() => {
    if (!publicKey) {
      setError(null);
      setTransactionStates([]);
    }
  }, [publicKey]);

  return <>
    {transactionStates.length > 0 && <div className="form-group">
      <div className="form-field">
        {transactionStates.map((state, key) => {
          return <SwapState key={key} formState={state} loading={loading}
                            executeState={executeTransactionState}
                            setLoading={setLoading} />;
        })}
      </div>
    </div>}
    <FormError error={error} />
    <div className="form-group">
      <div className="form-field">
        <button className="form-button" disabled={isValidForm || loading} onClick={handleSubmit}>
          {formTextSubmit}
        </button>
      </div>
    </div>
  </>;
}

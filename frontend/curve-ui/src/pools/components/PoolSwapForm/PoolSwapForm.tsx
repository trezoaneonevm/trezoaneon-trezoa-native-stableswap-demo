import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { TokenAmount, TransactionInstruction } from '@solana/web3.js';
import {
  delay,
  PreparatorySolanaTransaction,
  prepareSolanaInstruction
} from '@neonevm/solana-sign';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { Contract, formatUnits } from 'ethers';
import {
  CSPLToken,
  FormState,
  SwapTokenCommonData,
  SwapTokenData,
  SwapTokensResponse
} from '../../../models';
import { useProxyConnection } from '../../../wallet/ProxyConnection.tsx';
import { curveStableSwapFactoryAbi, curveStableSwapPoolAbi } from '../../../data';
import {
  approveTokenTransactionData,
  approveTokenV2Instruction,
  estimateScheduledGas,
  estimateStableSwapAmount,
  swapTokensMultipleWithGasFee,
  swapTokenTransactionData
} from '../../../api';
import { FormStateProcessing } from '../FormStateProcessing/FormStateProcessing';
import { poolService, PoolServiceKey } from '../../services/pool.service';
import { TokenField } from '../TokenField/TokenField';
import { queryClient } from '../../../main.tsx';

interface FormDataField {
  token: CSPLToken | null;
  amount: string;
}

interface PoolSwapFormData {
  from: FormDataField;
  to: FormDataField;
}

export function PoolSwapForm() {
  const { connected, publicKey } = useWallet();
  const { connection } = useConnection();
  const { poolAddress } = useParams();
  const {
    solanaUser,
    proxyApi,
    chainId,
    neonEvmProgram,
    provider
  } = useProxyConnection();

  const [fieldLoading, setFieldLoading] = useState<boolean>(false);
  const [formData, setFormData] = useState<PoolSwapFormData>({
    from: { token: null, amount: '' },
    to: { token: null, amount: '' }
  });

  const { data: addresses } = poolService.addresses();

  const stableSwapFactoryContract = useMemo(() => {
    if (addresses) {
      return new Contract(addresses?.contracts.stableSwapFactory, curveStableSwapFactoryAbi, provider);
    }
  }, [provider, addresses]);

  const stableSwapPoolContract = useMemo(() => {
    return new Contract(poolAddress!, curveStableSwapPoolAbi, provider);
  }, [provider, poolAddress]);

  const { data: poolTokens } = poolService.poolTokens(stableSwapFactoryContract!, poolAddress!);

  const {
    data: poolInfo,
    refetch: poolInfoUpdate
  } = poolService.poolInfo(provider, addresses?.contracts.stableSwapFactory!, poolAddress!);

  const { data: tokens } = poolService.tokens(provider, addresses?.tokens!, poolInfo?.coins ?? []);

  const formValidation = useMemo((): boolean => {
    const { from, to } = formData;
    const a = Number(from.amount);
    const b = Number(to.amount);
    const c = [NaN, 0];
    const fromBalance: TokenAmount = queryClient.getQueryData([PoolServiceKey.tokenBalance, from.token])!;
    return !from.amount || !to.amount || c.includes(a) || c.includes(b) || !fromBalance || !fromBalance?.amount ||
      Number(from.amount) > Number(fromBalance?.uiAmount);
  }, [formData]);

  const tokenFromTo = useMemo<CSPLToken[]>(() => {
    if (tokens.length) {
      const tokenFrom = formData.from.token!;
      const tokenTo = formData.to.token!;
      return [tokenFrom, tokenTo];
    }
    return [];
  }, [formData.from.token, formData.to.token]);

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
    console.log(tokenFromTo);
    const amountFrom = Number(formData.from.amount);
    const amountTo = Number(formData.to.amount);
    const { stableSwapFactory, erc20ForSPLFactory } = addresses?.contracts!;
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
      stableSwapPool: poolAddress!,
      stableSwapFactory,
      erc20ForSPLFactory,
      stableSwapPoolContract,
      stableSwapFactoryContract: stableSwapFactoryContract!,
      poolTokens: poolTokens!,
      chainId
    };
    const approveSwapTransaction = approveTokenTransactionData(params);
    const swapTransaction = await swapTokenTransactionData(params);
    const transactions = [
      approveSwapTransaction,
      swapTransaction
    ];
    const approveInstruction = await approveTokenV2Instruction(connection, solanaUser, neonEvmProgram, tokenFrom, amountFrom.toString());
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
    const method = (params: SwapTokenCommonData) => swapTokensMultipleWithGasFee(params, transactions, transactionGas, instructions);
    return method({ ...params, transactionGas });
  };

  const handleSwitch = () => {
    const { from, to } = formData;
    setFormData({ from: to, to: from });
  };

  const handleTokenData = (type: 'from' | 'to', value: FormDataField): void => {
    setFormData(prevData => ({ ...prevData, [type]: value }));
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
  }, [poolInfo, formData]);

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
    if (poolTokens && poolTokens?.length > 0 && amountFrom && Number(amountFrom) > 0) {
      setFieldLoading(true);
      estimateStableSwapAmount(stableSwapPoolContract, poolTokens, tokenFrom, tokenTo, amountFrom).then(balance => {
        // const amount = new Big(balance.toString()).div(new Big(10).pow(tokenTo.decimals)).toString();
        const amount = formatUnits(balance, tokenTo.decimals);
        handleTokenData('to', { token: formData.to.token, amount });
      }).then(() => delay(300)).then(() => {
        setFieldLoading(false);
      });
    } else {
      handleTokenData('to', { token: formData.to.token, amount: '' });
    }
  }, [formData.from.amount, tokenFromTo, provider, poolTokens]);

  useEffect(() => {
    if (tokens.length > 1 && poolTokens && poolTokens.length > 1) {
      const [addressFrom, addressTo] = poolTokens;
      const tokenFrom = tokens.find(t => t.address === addressFrom) ?? null;
      const tokenTo = tokens.find(t => t.address === addressTo) ?? null;
      setFormData(prevData => ({
        ...prevData,
        from: { token: tokenFrom, amount: '' },
        to: { token: tokenTo, amount: '' }
      }));
    }
  }, [tokens, poolTokens]);

  const refresh = async () => {
    poolInfoUpdate();
    await queryClient.refetchQueries({ queryKey: [PoolServiceKey.tokenBalance] });
  };

  return (
    <div className="flex flex-col gap-[10px]">
      <div className="form-group">
        <div className="form-field">
          <TokenField data={formData.from} tokensList={tokens}
                      excludedToken={formData.to.token}
                      setTokenData={handleTokenData}
                      label="From" type="from" />
        </div>
        <div className="form-divider">
          <button className="switch-tokens" type={'button'} onClick={handleSwitch}
                  disabled={fieldLoading}>
            <img src="/assets/icons/switch.svg" alt="Switch" />
          </button>
        </div>
        <div className="form-field">
          <TokenField data={formData.to} tokensList={tokens}
                      excludedToken={formData.from.token}
                      setTokenData={handleTokenData}
                      loading={fieldLoading}
                      disabled={true}
                      label="To" type="to" />
        </div>
      </div>
      <FormStateProcessing isValidForm={formDisabled} formStates={formStates} refresh={refresh}
                           textSubmit={buttonText} />
    </div>
  );
}

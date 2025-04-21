import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { useQuery } from '@tanstack/react-query';
import { SPLToken } from '@neonevm/token-transfer-core';
import { TransactionInstruction } from '@solana/web3.js';
import {
  delay,
  NeonAddress,
  PreparatorySolanaTransaction,
  prepareSolanaInstruction
} from '@neonevm/solana-sign';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { Contract } from 'ethers';
import { Big } from 'big.js';
import {
  CSPLToken,
  CTokenBalance,
  FormState,
  SwapTokenCommonData,
  SwapTokenData,
  SwapTokensResponse
} from '../../../models';
import { useProxyConnection } from '../../../wallet/ProxyConnection.tsx';
import { addresses, curveStableSwapFactoryAbi, curveStableSwapPoolAbi } from '../../../data';
import {
  approveTokenTransactionData,
  approveTokenV2Instruction,
  estimateScheduledGas,
  estimateStableSwapAmount,
  getPoolCoins,
  swapTokensMultipleWithGasFee,
  swapTokenTransactionData
} from '../../../api';
import { getTokenBalance } from '../../../utils';
import { TokenField } from '../../../swap/components';
import { FormStateProcessing } from '../FormStateProcessing/FormStateProcessing';
import { poolService } from '../../services/pool.service';

interface FormData {
  from: { token: string, amount: string },
  to: { token: string, amount: string },
}

export function PoolSwapForm() {
  const { connected, publicKey } = useWallet();
  const { connection } = useConnection();
  const { poolAddress } = useParams();
  const { tokens } = addresses;
  const { stableSwapFactory } = addresses.contracts;
  const {
    solanaUser,
    proxyApi,
    chainId,
    neonEvmProgram,
    provider
  } = useProxyConnection();

  const stableSwapFactoryContract = useMemo(() => {
    return new Contract(stableSwapFactory, curveStableSwapFactoryAbi, provider);
  }, [provider]);

  const stableSwapPoolContract = useMemo(() => {
    return new Contract(poolAddress!, curveStableSwapPoolAbi, provider);
  }, [provider, poolAddress]);

  const [fieldLoading, setFieldLoading] = useState<boolean>(false);
  const [balanceLoading, setBalanceLoading] = useState<boolean>(false);
  const [formData, setFormData] = useState<FormData>({
    from: { token: '', amount: '' },
    to: { token: '', amount: '' }
  });

  const { data: poolTokens } = useQuery<NeonAddress[]>({
    queryKey: [`poolTokens`],
    queryFn: () => {
      return getPoolCoins(stableSwapFactoryContract, poolAddress!);
    },
    enabled: !!poolAddress,
    initialData: []
  });

  const {
    data: poolInfo,
    refetch: poolInfoUpdate
  } = poolService.poolInfo(provider, stableSwapFactory, poolAddress!);

  const getBalance = async (addresses: NeonAddress[]): Promise<CTokenBalance[]> => {
    const result: CTokenBalance[] = [];
    for (const address of addresses) {
      const id = tokens.findIndex(i => i.address === address);
      if (id > -1) {
        const token = tokens[id];
        const cTokenBalance: CTokenBalance = { token, balance: undefined };
        cTokenBalance.balance = await getTokenBalance(connection, publicKey!, token);
        result.push(cTokenBalance);
      }
    }
    return result;
  };

  const { data: tokenBalanceList, refetch: updateTokenBalances } = useQuery<CTokenBalance[]>({
    queryKey: [`tokenBalanceList`, poolTokens],
    queryFn: () => getBalance(poolTokens),
    enabled: !!poolTokens,
    initialData: []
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
    if (tokens.length) {
      const tokenFrom = tokens.find(t => t.symbol === formData.from.token)!;
      const tokenTo = tokens.find(t => t.symbol === formData.to.token)!;
      return [tokenFrom, tokenTo];
    }
    return [];
  }, [formData.from.token, formData.to.token, tokens.length]);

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
    const { stableSwapFactory, erc20ForSPLFactory } = addresses.contracts;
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
      stableSwapFactoryContract,
      poolTokens,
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

  const handleTokenData = (type: 'from' | 'to', value: {
    token: string;
    amount: string;
  }): void => {
    setFormData(prevData => ({ ...prevData, [type]: value }));
  };

  const updateTokenBalance = async (token: SPLToken): Promise<void> => {
    const id = tokenBalanceList.findIndex(i => i.token.address === token.address);
    setBalanceLoading(true);
    if (id > -1) {
      const cTokenBalance = tokenBalanceList[id];
      cTokenBalance.balance = await getTokenBalance(connection, publicKey!, token);
    }
    // setTokenBalanceList(() => tokenBalanceList);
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
    poolInfoUpdate();
    updateTokenBalances();
    // await Promise.all(balancesUpdate.map(d => d()));
  };

  return (
    <div className="flex flex-col gap-[10px]">
      <div className="form-group">
        <div className="form-field">
          <TokenField data={formData.from} tokensList={tokenBalanceList}
                      excludedToken={formData.to.token}
                      setTokenData={handleTokenData}
                      updateTokenBalance={updateTokenBalance}
                      // maxAmount={MAX_AMOUNT}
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
                      // maxAmount={MAX_AMOUNT}
                      loading={fieldLoading || balanceLoading}
                      disabled={true}
                      label="To" type="to" />
        </div>
      </div>
      <FormStateProcessing isValidForm={formDisabled} formStates={formStates} refresh={refresh}
                           textSubmit={buttonText} />
    </div>
  );
}

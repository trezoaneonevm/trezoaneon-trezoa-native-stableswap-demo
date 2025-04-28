import { EstimateScheduledTransaction, PreparatorySolanaTransaction } from '@neonevm/solana-sign';
import { TransactionInstruction } from '@solana/web3.js';
import { useMemo } from 'react';
import { useParams } from 'react-router';
import { formatUnits } from 'ethers';
import { CreatePoolParams, FormState, SwapTokensResponse } from '../../../models';
import {
  createMultipleTransactionWithGasFee,
  estimateScheduledGas,
  removeLiquidityData
} from '../../../api';
import { useProxyConnection } from '../../../wallet/ProxyConnection';
import { FormStateProcessing } from '../FormStateProcessing/FormStateProcessing';
import { poolService } from '../../services/pool.service';

export function PoolWithdrawForm() {
  const { provider, proxyApi, neonEvmProgram, solanaUser, chainId } = useProxyConnection();
  const { poolAddress } = useParams();
  const { data: addresses } = poolService.addresses();

  const {
    data: poolInfo,
    refetch: poolInfoUpdate
  } = poolService.poolInfo(provider, addresses?.contracts.stableSwapFactory!, poolAddress!);

  const {
    data: poolBalance,
    refetch: poolBalanceUpdate,
    isFetching,
    isLoading
  } = poolService.poolBalance(provider, poolAddress!, solanaUser?.neonWallet!);

  const isValidForm = useMemo(() => {
    return !solanaUser || !poolInfo || !poolBalance || isLoading || isFetching;
  }, [poolInfo, solanaUser, poolBalance, isLoading, isFetching]);

  const createWithdrawMethod = async (nonce: number): Promise<SwapTokensResponse> => {
    const params: CreatePoolParams = {
      nonce,
      neonEvmProgram,
      solanaUser,
      chainId
    };
    const transactions: EstimateScheduledTransaction[] = [];
    const preparatorySolanaTransactions: PreparatorySolanaTransaction[] = [];
    const instructions: TransactionInstruction[] = [];
    const minAmounts: number[] = poolInfo!.coins.map(_ => 0);
    const liquidityData = removeLiquidityData(provider, poolAddress!, solanaUser.neonWallet, poolBalance, minAmounts);
    transactions.push(liquidityData);

    const transactionGas = await estimateScheduledGas(proxyApi, {
      scheduledSolanaPayer: solanaUser.publicKey.toBase58(),
      transactions,
      preparatorySolanaTransactions
    });
    return createMultipleTransactionWithGasFee(params, transactionGas, transactions, instructions);
  };

  const formStates = useMemo<FormState[]>(() => {
    return [{
      id: 0,
      title: `Withdraw tokens from ${poolInfo?.pool.name} Pool`,
      status: `NotStarted`,
      signature: ``,
      isCompleted: false,
      method: createWithdrawMethod,
      data: undefined
    }];
  }, [poolBalance, poolInfo]);

  const poolBalanceInfo = useMemo<string>(() => {
    if (poolBalance && poolInfo) {
      return `Available: ${formatUnits(poolBalance, poolInfo.pool.decimals)} ${poolInfo.pool.symbol}`;
    }
    return `Available: 0`;
  }, [poolBalance, poolInfo]);

  const refresh = async () => {
    poolInfoUpdate();
    poolBalanceUpdate();
  };

  return <div className="flex flex-col gap-[10px]">
    <div className="form-group">
      <div className="flex flex-row justify-between gap-[10px]">
        <p>{poolBalanceInfo}</p>
        {isFetching && <div className={'flex flex-row items-center justify-center w-[24px] h-[24px]'}>
          <img className="animate-spin" src="/assets/icons/loading.svg" width="24px" height="24px" alt="" />
        </div>}
      </div>
    </div>
    <FormStateProcessing isValidForm={isValidForm} formStates={formStates} refresh={refresh}
                         textSubmit={'Withdraw'} />
  </div>;
}

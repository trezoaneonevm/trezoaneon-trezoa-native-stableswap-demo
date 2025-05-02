import { PreparatorySolanaTransaction, TransactionData } from '@neonevm/solana-sign';
import { useMemo } from 'react';
import { useParams } from 'react-router';
import { formatUnits } from 'ethers';
import { FormState, SwapTokensResponse } from '../../../models';
import { removeLiquidityData } from '../../../api';
import { useProxyConnection } from '../../../wallet/ProxyConnection';
import { FormStateProcessing } from '../FormStateProcessing/FormStateProcessing';
import { poolService } from '../../services/pool.service';

export function PoolWithdrawForm() {
  const { provider, proxyApi, solanaUser } = useProxyConnection();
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
    const preparatorySolanaTransactions: PreparatorySolanaTransaction[] = [];
    const minAmounts: number[] = poolInfo!.coins.map(_ => 0);
    const liquidityData = removeLiquidityData(provider, poolAddress!, solanaUser.neonWallet, poolBalance, minAmounts);
    const transactionsData: TransactionData[] = [liquidityData];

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
      title: `Withdraw tokens from ${poolInfo?.pool.name} Pool`,
      status: `NotStarted`,
      signature: ``,
      isCompleted: false,
      method: createWithdrawMethod,
      data: undefined
    }];
  }, [poolBalance, poolInfo]);

  const poolBalanceInfo = useMemo<string>(() => {
    if (poolBalance && poolInfo && solanaUser) {
      return `Available: ${formatUnits(poolBalance, poolInfo.pool.decimals)} ${poolInfo.pool.symbol}`;
    }
    return `Available: 0`;
  }, [poolBalance, poolInfo, solanaUser]);

  const refresh = async () => {
    poolInfoUpdate();
    poolBalanceUpdate();
  };

  return <div className="flex flex-col gap-[10px]">
    <div className="form-group">
      <div className="flex flex-row justify-between gap-[10px]">
        <p>{poolBalanceInfo}</p>
        {isFetching &&
          <div className={'flex flex-row items-center justify-center w-[24px] h-[24px]'}>
            <img className="animate-spin" src="/assets/icons/loading.svg" width="24px" height="24px"
                 alt="" />
          </div>}
      </div>
    </div>
    <FormStateProcessing isValidForm={isValidForm} formStates={formStates} refresh={refresh}
                         textSubmit={'Withdraw'} />
  </div>;
}

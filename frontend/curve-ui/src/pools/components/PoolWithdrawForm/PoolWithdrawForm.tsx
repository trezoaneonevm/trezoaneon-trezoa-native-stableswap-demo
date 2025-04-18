import { EstimateScheduledTransaction, PreparatorySolanaTransaction } from '@neonevm/solana-sign';
import { TransactionInstruction } from '@solana/web3.js';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useParams } from 'react-router';
import { Contract, formatUnits } from 'ethers';
import { CreatePoolParams, FormState, SwapTokensResponse } from '../../../models';
import { addresses, curveStableSwapPoolAbi } from '../../../data';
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
  const { contracts: { stableSwapFactory } } = addresses;

  const {
    data: poolInfo,
    refetch: poolInfoUpdate
  } = poolService.poolInfo(provider, stableSwapFactory, poolAddress!);

  const { data: poolBalance, refetch: poolBalanceUpdate } = useQuery({
    queryKey: ['poolBalance', poolAddress],
    queryFn: async () => {
      const poolStableSwapContract = new Contract(poolAddress!, curveStableSwapPoolAbi, provider);
      return poolStableSwapContract.balanceOf(solanaUser.neonWallet);
    },
    enabled: !!poolAddress && !!provider && !!solanaUser
  });

  const isValidForm = useMemo(() => !solanaUser || !poolBalance, [!solanaUser, poolBalance]);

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
  }

  return <div className="flex flex-col gap-[10px]">
    <div className="form-group">
      <div className="flex flex-col gap-[10px]">
        <p>{poolBalanceInfo}</p>
      </div>
    </div>
    <FormStateProcessing isValidForm={isValidForm} formStates={formStates} refresh={refresh}
                         textSubmit={'Withdraw'} />
  </div>;
}

import { EstimateScheduledTransaction } from '@neonevm/solana-sign';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { SwapForm } from './components';
import {
  approveTokensForSwapTransactionData,
  approveTokenV1Instruction,
  pancakeSwapTransactionData,
  swapTokensMultipleWithGasFee,
  transferTokenToNeonTransactionData,
  transferTokenToSolanaTransactionData
} from '../api/swap';
import { CSPLToken, SwapTokenData, TokensListResponse } from '../models';

export function SwapPage() {
  const { data: addresses, isFetched } = useQuery<TokensListResponse>({
    queryKey: [`addresses`],
    enabled: false,
    staleTime: Infinity
  });

  const tokensV1 = useMemo<CSPLToken[]>(() => {
    if (addresses) {
      return addresses.tokensV1;
    }
    return [];
  }, [addresses, isFetched]);

  const v1DataMethod = async (params: SwapTokenData): Promise<EstimateScheduledTransaction[]> => {
    const claimTransaction = transferTokenToNeonTransactionData(params);
    const approveSwapTransaction = approveTokensForSwapTransactionData(params);
    const swapTransaction = pancakeSwapTransactionData(params);
    const transferSolanaTransaction = await transferTokenToSolanaTransactionData(params);
    return [
      claimTransaction,
      approveSwapTransaction,
      swapTransaction,
      transferSolanaTransaction
    ];
  };

  return <div className="mx-auto">
    <SwapForm tokensList={tokensV1} dataMethod={v1DataMethod}
              approveMethod={approveTokenV1Instruction}
              swapMethod={swapTokensMultipleWithGasFee}></SwapForm>
  </div>;
}

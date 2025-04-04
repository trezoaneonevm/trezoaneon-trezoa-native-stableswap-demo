import { EstimateScheduledTransaction } from '@neonevm/solana-sign';
import { useMemo } from 'react';
import { SwapForm } from './components';
import {
  approveTokenTransactionData,
  approveTokenV2Instruction,
  swapTokensMultipleWithGasFee,
  swapTokenTransactionData
} from '../api';
import { CSPLToken, SwapTokenData } from '../models';
import { addresses } from '../data';

export default function SwapPage() {

  const tokens = useMemo<CSPLToken[]>(() => {
    if (addresses) {
      return addresses.tokens;
    }
    return [];
  }, [addresses]);

  const dataMethod = async (params: SwapTokenData): Promise<EstimateScheduledTransaction[]> => {
    const approveSwapTransaction = approveTokenTransactionData(params);
    const swapTransaction = await swapTokenTransactionData(params);
    return [
      approveSwapTransaction,
      swapTransaction
    ];
  };

  return <div className="mx-auto my-auto max-w-[620px]">
    <h3 className='mb-[20px]'>Curve swap</h3>
    <SwapForm tokensList={tokens} dataMethod={dataMethod}
              approveMethod={approveTokenV2Instruction}
              swapMethod={swapTokensMultipleWithGasFee}></SwapForm>
  </div>;
}

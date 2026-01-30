import {
  NeonAddress,
  PreparatorySolanaTransaction,
  prepareSolanaInstruction,
  TransactionData
} from '@neonevm/trezoa-sign';
import { useConnection, useWallet } from '@trezoa/wallet-adapter-react';
import { TransactionInstruction } from '@trezoa/web3.js';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { parseUnits } from 'ethers';
import { useProxyConnection } from '../../../wallet/ProxyConnection';
import { FormState, PoolDepositFormData, SwapTokensResponse } from '../../../models';
import { addLiquidityData, approveLiquidityData, approveTokenV2Instruction } from '../../../api';
import { FormStateProcessing } from '../FormStateProcessing/FormStateProcessing';
import { PoolTokenField } from '../PoolTokenField/PoolTokenField';
import { poolService, PoolServiceKey } from '../../services/pool.service';
import { queryClient } from '../../../main';
import { ContentLoading } from '../Loading/ContentLoading';
import '../../../styles/forms.css';

export function PoolDepositForm() {
  const { provider, proxyApi, neonEvmProgram, solanaUser } = useProxyConnection();
  const { poolAddress } = useParams();
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const [formData, setFormData] = useState<PoolDepositFormData>({ tokens: [] });

  const { data: addresses } = poolService.addresses();

  const {
    data: poolInfo,
    refetch: poolInfoUpdate,
    isLoading
  } = poolService.poolInfo(provider, addresses?.contracts.stableSwapFactory!, poolAddress!);

  const { data: tokens } = poolService.tokens(provider, addresses?.tokens!, poolInfo?.coins ?? []);

  const isValidForm = useMemo(() => {
    return !solanaUser || isLoading || formData.tokens.some(token => token.amount.length === 0);
  }, [solanaUser, formData, formData.tokens, isLoading]);

  const handleValue = (token: NeonAddress, value: string) => {
    const id = formData.tokens.findIndex(i => i.token === token);
    if (id > -1) {
      formData.tokens[id].amount = value;
    }
    setFormData({ ...formData });
  };

  const createDepositMethod = async (nonce: number): Promise<SwapTokensResponse> => {
    const transactionsData: TransactionData[] = [];
    const preparatorySolanaTransactions: PreparatorySolanaTransaction[] = [];
    const solanaInstructions: TransactionInstruction[] = [];
    const amounts: bigint[] = [];
    for (const item of formData.tokens) {
      const token = addresses?.tokens.find(i => i.address === item.token);
      if (token) {
        const approveData = approveLiquidityData(provider, token, poolAddress!, solanaUser.neonWallet, item.amount);
        const approveInstruction = await approveTokenV2Instruction(connection, solanaUser, neonEvmProgram, token, item.amount);
        transactionsData.push(approveData);
        amounts.push(parseUnits(item.amount, token.decimals));
        if (approveInstruction) {
          preparatorySolanaTransactions.push({
            instructions: [prepareSolanaInstruction(approveInstruction!)]
          });
          solanaInstructions.push(approveInstruction);
        }
      }
    }
    const liquidityData = addLiquidityData(provider, poolAddress!, solanaUser.neonWallet, amounts);
    transactionsData.push(liquidityData);

    const transactionGas = await proxyApi.estimateScheduledTransactionGas({
      solanaPayer: solanaUser.publicKey,
      transactions: transactionsData,
      preparatorySolanaTransactions
    });

    return proxyApi.createMultipleTransaction({
      nonce,
      transactionGas,
      transactionsData,
      solanaInstructions
    });
  };

  const formStates = useMemo<FormState[]>(() => {
    return [{
      id: 0,
      title: `Deposit tokens to ${poolInfo?.pool.name} Pool`,
      status: `NotStarted`,
      signature: ``,
      isCompleted: false,
      method: createDepositMethod,
      data: undefined
    }];
  }, [formData]);

  useEffect(() => {
    if (poolInfo && poolInfo.coins.length) {
      const tokens: PoolDepositFormData['tokens'] = [];
      for (const token of poolInfo.coins) {
        tokens.push({ token, amount: '' });
      }
      setFormData({ tokens });
    }
  }, [poolInfo]);

  useEffect(() => {
    if (!publicKey) {
      queryClient.removeQueries({ queryKey: [PoolServiceKey.tokenBalance] });
    }
  }, [publicKey]);

  async function refresh() {
    await queryClient.refetchQueries({ queryKey: [PoolServiceKey.tokenBalance] });
    await poolInfoUpdate();
  }

  return <div className="flex flex-col gap-[10px]">
    <div className="form-group">
      <div className="flex flex-col gap-[10px]">
        {formData.tokens.length > 0 ? formData.tokens.map((data, key) =>
            <PoolTokenField key={key} setValue={handleValue} value={data.amount}
                            tokenAddress={data.token} tokens={tokens} />) :
          <ContentLoading />}
      </div>
    </div>
    <FormStateProcessing isValidForm={isValidForm} formStates={formStates} refresh={refresh}
                         textSubmit={'Deposit'} />
  </div>;
}

import {
  EstimateScheduledTransaction,
  NeonAddress,
  PreparatorySolanaTransaction,
  prepareSolanaInstruction
} from '@neonevm/solana-sign';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { TransactionInstruction } from '@solana/web3.js';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { parseUnits } from 'ethers';
import { useProxyConnection } from '../../../wallet/ProxyConnection';
import {
  CreatePoolParams,
  FormState,
  PoolDepositFormData,
  SwapTokensResponse
} from '../../../models';
import {
  addLiquidityData,
  approveLiquidityData,
  approveTokenV2Instruction,
  createMultipleTransactionWithGasFee,
  estimateScheduledGas
} from '../../../api';
import { FormStateProcessing } from '../FormStateProcessing/FormStateProcessing';
import { PoolTokenField } from '../PoolTokenField/PoolTokenField';
import { poolService, PoolServiceKey } from '../../services/pool.service';
import { queryClient } from '../../../main';
import { ContentLoading } from '../Loading/ContentLoading';
import '../../../styles/forms.css';

export function PoolDepositForm() {
  const { provider, proxyApi, neonEvmProgram, solanaUser, chainId } = useProxyConnection();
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
    const params: CreatePoolParams = {
      nonce,
      neonEvmProgram,
      solanaUser,
      chainId
    };
    const transactions: EstimateScheduledTransaction[] = [];
    const preparatorySolanaTransactions: PreparatorySolanaTransaction[] = [];
    const instructions: TransactionInstruction[] = [];
    const amounts: bigint[] = [];
    for (const item of formData.tokens) {
      const token = addresses?.tokens.find(i => i.address === item.token);
      if (token) {
        const approveData = approveLiquidityData(provider, token, poolAddress!, solanaUser.neonWallet, item.amount);
        const approveInstruction = await approveTokenV2Instruction(connection, solanaUser, neonEvmProgram, token, item.amount);
        transactions.push(approveData);
        amounts.push(parseUnits(item.amount, token.decimals));
        if (approveInstruction) {
          preparatorySolanaTransactions.push({
            instructions: [prepareSolanaInstruction(approveInstruction!)]
          });
          instructions.push(approveInstruction);
        }
      }
    }
    const liquidityData = addLiquidityData(provider, poolAddress!, solanaUser.neonWallet, amounts);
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

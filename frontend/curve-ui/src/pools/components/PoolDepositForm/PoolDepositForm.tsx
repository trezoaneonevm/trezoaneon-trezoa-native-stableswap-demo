import {
  EstimateScheduledTransaction,
  NeonAddress,
  PreparatorySolanaTransaction,
  prepareSolanaInstruction
} from '@neonevm/solana-sign';
import { useConnection } from '@solana/wallet-adapter-react';
import { useQuery } from '@tanstack/react-query';
import { TransactionInstruction } from '@solana/web3.js';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { isAddress, parseUnits } from 'ethers';
import { PoolTokenField } from '../PoolTokenField/PoolTokenField';
import { useProxyConnection } from '../../../wallet/ProxyConnection';
import {
  CreatePoolParams,
  FormState,
  PoolDepositFormData,
  PoolTokensResponse,
  SwapTokensResponse
} from '../../../models';
import { addresses } from '../../../data';
import {
  addLiquidityData,
  approveLiquidityData,
  approveTokenV2Instruction,
  createMultipleTransactionWithGasFee,
  estimateScheduledGas,
  getPoolInfo
} from '../../../api';
import { FormStateProcessing } from '../FormStateProcessing/FormStateProcessing';
import '../../../styles/forms.css';

export function PoolDepositForm() {
  const { provider, proxyApi, neonEvmProgram, solanaUser, chainId } = useProxyConnection();
  const { poolAddress } = useParams();
  const { connection } = useConnection();
  const [formData, setFormData] = useState<PoolDepositFormData>({ tokens: [] });

  const { data: poolInfo, refetch: poolInfoUpdate } = useQuery<PoolTokensResponse>({
    queryKey: [`pool.${poolAddress}`, poolAddress, provider],
    queryFn: () => {
      const { stableSwapFactory } = addresses.contracts;
      return getPoolInfo(provider, stableSwapFactory, poolAddress!);
    },
    enabled: !!provider && isAddress(poolAddress)
  });

  const isValidForm = useMemo(() => {
    return !solanaUser || formData.tokens.some(token => token.amount.length === 0);
  }, [!solanaUser, formData, formData.tokens]);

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
    console.log(formData.tokens);
    for (const item of formData.tokens) {
      const token = addresses.tokens.find(i => i.address === item.token);
      console.log(token);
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

  return <div className="flex flex-col gap-[10px]">
    <div className="form-group">
      <div className="flex flex-col gap-[10px]">
        {formData.tokens.map((data, key) =>
          <PoolTokenField key={key} setValue={handleValue} value={data.amount}
                          tokenAddress={data.token} />)}
      </div>
    </div>
    <FormStateProcessing isValidForm={isValidForm} formStates={formStates} refresh={poolInfoUpdate}
                         textSubmit={'Deposit'} />
  </div>;
}

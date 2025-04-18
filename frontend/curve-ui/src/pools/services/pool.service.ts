import { NeonAddress } from '@neonevm/solana-sign';
import { useQueries, useQuery } from '@tanstack/react-query';
import { Connection, PublicKey } from '@solana/web3.js';
import { isAddress, JsonRpcProvider } from 'ethers';
import { addresses } from '../../data';
import { getTokenBalance } from '../../utils';
import { CSPLToken, PoolTokensResponse } from '../../models';
import { getPoolInfo, getPoolList } from '../../api';

export const enum PoolServiceKey {
  walletBalances = 'walletBalances',
  pool = 'pool',
}

export class PoolService {

  pools(provider: JsonRpcProvider, stableSwapFactory: NeonAddress) {
    return useQuery({
      queryKey: [`pools`],
      queryFn: () => getPoolList(provider, stableSwapFactory),
      enabled: !!provider && isAddress(stableSwapFactory),
      initialData: []
    });
  }

  poolInfo(provider: JsonRpcProvider, stableSwapFactory: NeonAddress, poolAddress: NeonAddress) {
    return useQuery<PoolTokensResponse>({
      queryKey: [`${PoolServiceKey.pool}.${poolAddress}`, poolAddress, provider],
      queryFn: () => {
        return getPoolInfo(provider, stableSwapFactory, poolAddress!);
      },
      enabled: !!provider && isAddress(stableSwapFactory) && isAddress(poolAddress)
    });
  }

  tokenBalances(connection: Connection, publicKey: PublicKey, tokenAddresses: NeonAddress[]) {
    return useQueries({
      queries: tokenAddresses.map(tokenAddress => ({
        queryKey: [PoolServiceKey.walletBalances, tokenAddress],
        queryFn: () => {
          const token = addresses.tokens.find(token => token.address === tokenAddress);
          return getTokenBalance(connection, publicKey as PublicKey, token as CSPLToken);
        },
        enabled: !!connection && !!publicKey && !!tokenAddresses && tokenAddresses.length > 0
      })),
      combine: (results) => {
        return {
          data: results.map((result) => result.data),
          isPending: results.some((result) => result.isPending),
          refetchAll: results.map(result => result.refetch)
        };
      }
    });
  }
}

export const poolService = new PoolService();

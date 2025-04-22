import { NeonAddress } from '@neonevm/solana-sign';
import { useQueries, useQuery } from '@tanstack/react-query';
import { Connection, PublicKey } from '@solana/web3.js';
import { isAddress, JsonRpcProvider } from 'ethers';
import { addresses } from '../../data';
import { getTokenBalance } from '../../utils';
import { CSPLToken, PoolTokensResponse } from '../../models';
import { getPoolInfo, getPoolList, getTokenInfo } from '../../api';

export const enum PoolServiceKey {
  walletBalances = 'walletBalances',
  pool = 'pool',
  tokens = 'tokens',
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

  tokens(provider: JsonRpcProvider, tokenAddresses: NeonAddress[]) {
    return useQueries({
      queries: tokenAddresses.map(address => ({
        queryKey: ['tokens', address],
        queryFn: () => {
          const id = addresses.tokens.findIndex(i => i.address === address);
          if (id > -1) {
            return addresses.tokens[id];
          }
          return getTokenInfo(provider, address);
        },
        enabled: !!provider && !!address
      })),
      combine(results) {
        const data = [];
        const isPending = results.some((result) => result.isPending);
        for (const result of results) {
          if (result.data) {
            data.push(result.data);
          }
        }
        return { data, isPending };
      }
    });
  }
}

export const poolService = new PoolService();

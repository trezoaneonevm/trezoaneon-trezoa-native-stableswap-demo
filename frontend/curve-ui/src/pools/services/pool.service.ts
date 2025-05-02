import {
  NeonAddress,
  NeonProxyRpcApi,
  SolanaAddress,
  SolanaNeonAccount
} from '@neonevm/solana-sign';
import { useQueries, useQuery, UseQueryResult } from '@tanstack/react-query';
import { Connection, PublicKey, TokenAmount } from '@solana/web3.js';
import { Contract, formatUnits, isAddress, JsonRpcProvider } from 'ethers';
import { curveStableSwapPoolAbi } from '../../data';
import { getTokenBalance } from '../../utils';
import { CSPLToken, PoolTokensResponse, TokensList } from '../../models';
import { getPoolCoins, getPoolInfo, getPoolList, getTokenInfo, getTokensList } from '../../api';
import { PROXY_ENV } from '../../environments';

export const enum PoolServiceKey {
  proxyState = 'proxyState',
  pools = 'pools',
  pool = 'pool',
  poolBalance = 'poolBalance',
  poolTokens = 'poolTokens',
  tokens = 'tokens',
  tokenBalance = 'tokenBalance',
  walletBalance = 'walletBalance',
  neonWalletBalance = 'neonWalletBalance',
  addresses = 'addresses',
}

export class PoolService {
  proxyInit(proxyApi: NeonProxyRpcApi, publicKey: PublicKey) {
    return useQuery({
      queryKey: [PoolServiceKey.proxyState],
      queryFn: () => proxyApi.init(publicKey),
      enabled: !!proxyApi && !!publicKey,
      staleTime: 0
    });
  }

  pools(provider: JsonRpcProvider, stableSwapFactory: NeonAddress) {
    return useQuery({
      queryKey: [PoolServiceKey.pools],
      queryFn: () => getPoolList(provider, stableSwapFactory),
      enabled: !!provider && isAddress(stableSwapFactory),
      initialData: [],
      staleTime: 0
    });
  }

  poolInfo(provider: JsonRpcProvider, stableSwapFactory: NeonAddress, poolAddress: NeonAddress) {
    return useQuery<PoolTokensResponse>({
      queryKey: [PoolServiceKey.pool, stableSwapFactory, poolAddress],
      queryFn: () => getPoolInfo(provider, stableSwapFactory, poolAddress),
      enabled: !!provider && isAddress(stableSwapFactory) && isAddress(poolAddress)
    });
  }

  poolTokens(factoryContract: Contract, poolAddress: NeonAddress) {
    return useQuery<NeonAddress[]>({
      queryKey: [PoolServiceKey.poolTokens],
      queryFn: () => getPoolCoins(factoryContract, poolAddress!),
      enabled: !!factoryContract && isAddress(poolAddress)
    });
  }

  poolBalance(provider: JsonRpcProvider, poolAddress: NeonAddress, neonWallet: NeonAddress) {
    return useQuery({
      queryKey: [PoolServiceKey.poolBalance, poolAddress],
      queryFn: async () => {
        const poolStableSwapContract = new Contract(poolAddress!, curveStableSwapPoolAbi, provider);
        return poolStableSwapContract.balanceOf(neonWallet);
      },
      enabled: !!provider && isAddress(poolAddress) && isAddress(neonWallet),
      staleTime: 1e4
    });
  }

  tokenBalance(connection: Connection, publicKey: PublicKey, addressSPL: SolanaAddress) {
    return useQuery<TokenAmount>({
      queryKey: [PoolServiceKey.tokenBalance, publicKey, addressSPL],
      queryFn: () => getTokenBalance(connection, publicKey, addressSPL),
      enabled: !!publicKey && !!addressSPL
    });
  }

  addresses(): UseQueryResult<TokensList> {
    return useQuery<TokensList>({
      queryKey: [PoolServiceKey.addresses],
      queryFn: () => getTokensList(PROXY_ENV),
      staleTime: Infinity
    });
  }

  tokens(provider: JsonRpcProvider, tokens: CSPLToken[], tokenAddresses: NeonAddress[]) {
    return useQueries({
      queries: tokenAddresses.map(address => ({
        queryKey: [PoolServiceKey.tokens, address],
        queryFn: () => {
          const id = tokens.findIndex(i => i.address === address);
          if (id > -1) {
            return tokens[id];
          }
          return getTokenInfo(provider, address);
        },
        enabled: !!provider && !!tokens && !!address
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

  walletBalance(connection: Connection, publicKey: PublicKey) {
    return useQuery<number>({
      queryKey: [PoolServiceKey.walletBalance, publicKey],
      queryFn: () => connection.getBalance(publicKey),
      enabled: !!publicKey
    });
  }

  neonWalletBalance(provider: JsonRpcProvider, solanaUser: SolanaNeonAccount) {
    return useQuery({
      queryKey: [PoolServiceKey.neonWalletBalance, solanaUser?.neonWallet],
      queryFn: async ({ queryKey }): Promise<bigint> => {
        const [_, neonAddress] = queryKey;
        const balance = await provider.getBalance(neonAddress!);
        if (balance) {
          console.log(`${neonAddress}: ${formatUnits(balance.toString())} SOL`);
          return balance;
        }
        return 0n;
      },
      enabled: !!provider && !!solanaUser
    });
  }
}

export const poolService = new PoolService();

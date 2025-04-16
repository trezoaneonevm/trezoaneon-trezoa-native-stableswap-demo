import { useQuery } from '@tanstack/react-query';
import { NavLink, Outlet, useParams } from 'react-router';
import { formatUnits, isAddress } from 'ethers';
import { JSX, useMemo } from 'react';
import { addresses } from '../data';
import { getPoolInfo } from '../api';
import { useProxyConnection } from '../wallet/ProxyConnection';
import { PoolTokenFeeInfo, PoolTokensResponse } from '../models';
import { PoolTokenFee } from './components/PoolTokenFee/PoolTokenFee';
import { Address } from './components/Address/Address';
import './PoolPage.css';

export default function PoolPage(): JSX.Element {
  const { provider } = useProxyConnection();
  const { poolAddress } = useParams();

  const { data: poolInfo, isLoading } = useQuery<PoolTokensResponse>({
    queryKey: [`pool.${poolAddress}`, poolAddress, provider],
    queryFn: () => {
      const { stableSwapFactory } = addresses.contracts;
      return getPoolInfo(provider, stableSwapFactory, poolAddress!);
    },
    enabled: !!provider && isAddress(poolAddress)
  });

  const poolTokens = useMemo<PoolTokenFeeInfo[]>(() => {
    const result: PoolTokenFeeInfo[] = [];
    if (poolInfo) {
      const { tokens } = addresses;
      const { balances, coins, fees } = poolInfo;
      for (let i = 0; i < coins.length; i++) {
        const coin = coins[i];
        const id = tokens.findIndex(i => i.address === coin);
        if (id > -1) {
          const token = tokens[id];
          const balance = balances[i];
          const feesBalance = fees[i];
          result.push({
            token,
            balance: `${formatUnits(balance, token.decimals)} ${token.symbol}`,
            fee: `${formatUnits(feesBalance, 8)}%`
          });
        }
      }
    }
    return result;
  }, [poolInfo]);

  return <div className={'flex flex-col gap-[12px]'}>
    <div className={'pool-page-item'}>
      {isLoading ?
        <div>Loading...</div> :
        <>
          <h3>
            <span>{poolInfo?.pool.name}</span>
            <Address address={poolAddress!} className={'text-[14px]'} />
          </h3>
          <p>{poolInfo?.pool.symbol}</p>
        </>}
    </div>
    <div className={'pool-page-item mb-[20px]'}>
      {poolTokens.map((token, key) => <PoolTokenFee key={key} token={token} />)}
    </div>
    <div className="button-group mb-[20px]">
      <NavLink className={'button'} to={'deposit'}>Deposit</NavLink>
      <NavLink className={'button'} to={'withdraw'}>Withdraw</NavLink>
      <NavLink className={'button'} to={'swap'}>Swap</NavLink>
    </div>
    <div className={'pool-page-forms'}>
      <Outlet />
    </div>
  </div>;
}

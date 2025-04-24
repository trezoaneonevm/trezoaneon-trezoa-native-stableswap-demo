import { NavLink, Outlet, useParams } from 'react-router';
import { formatUnits } from 'ethers';
import { JSX, useMemo } from 'react';
import { useProxyConnection } from '../wallet/ProxyConnection';
import { PoolTokenFeeInfo } from '../models';
import { PoolTokenFee } from './components/PoolTokenFee/PoolTokenFee';
import { Address } from './components/Address/Address';
import { poolService } from './services/pool.service';
import { ContentLoading } from './components/Loading/ContentLoading';
import './PoolPage.css';

export default function PoolPage(): JSX.Element {
  const { provider } = useProxyConnection();
  const { poolAddress } = useParams();
  const { data: addresses } = poolService.addresses();

  const {
    data: poolInfo,
    isLoading
  } = poolService.poolInfo(provider, addresses?.contracts.stableSwapFactory!, poolAddress!);

  const { data: tokens } = poolService.tokens(provider, addresses?.tokens!, poolInfo?.coins ?? []);

  const poolTokens = useMemo<PoolTokenFeeInfo[]>(() => {
    const result: PoolTokenFeeInfo[] = [];
    if (poolInfo && tokens.length > 0) {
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
  }, [poolInfo, tokens]);

  return <div className={'flex flex-col gap-[12px]'}>
    <div className={'pool-page-item'}>
      {!poolInfo || isLoading ? <ContentLoading /> :
        <>
          <h3>
            <span>{poolInfo?.pool.name}</span>
            <Address address={poolAddress!} className={'text-[14px]'} />
          </h3>
          <p>{poolInfo?.pool.symbol}</p>
        </>}
    </div>
    {poolTokens.length > 0 && <div className={'pool-page-item mb-[20px]'}>
      {poolTokens.map((token, key) => <PoolTokenFee key={key} token={token} />)}
    </div>}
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

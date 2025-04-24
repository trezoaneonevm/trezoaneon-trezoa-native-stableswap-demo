import { NeonAddress } from '@neonevm/solana-sign';
import { useNavigate } from 'react-router';
import { formatUnits } from 'ethers';
import { useMemo } from 'react';
import { useProxyConnection } from '../../../wallet/ProxyConnection';
import { PoolCoins } from '../PoolCoins/PoolCoins';
import { Address } from '../Address/Address';
import './PoolItem.css';
import { poolService } from '../../services/pool.service.ts';

interface Props {
  poolAddress: NeonAddress;
}

export function PoolItem(props: Props) {
  const { poolAddress } = props;
  const { provider } = useProxyConnection();
  const navigate = useNavigate();

  const { data: addresses } = poolService.addresses();

  const {
    data: poolInfo,
    isFetching
  } = poolService.poolInfo(provider, addresses?.contracts.stableSwapFactory!, poolAddress!);

  const { data: tokens } = poolService.tokens(provider, addresses?.tokens!, poolInfo?.coins ?? []);

  const poolAmounts = useMemo<string[]>(() => {
    const result: string[] = [];
    if (poolInfo && tokens.length > 0) {
      const { balances, coins, fees } = poolInfo;
      for (let i = 0; i < coins.length; i++) {
        const coin = coins[i];
        const id = tokens.findIndex(i => i.address === coin);
        if (id > -1) {
          const token = tokens[id];
          const balance = balances[i];
          const feesBalance = fees[i];

          result.push(`${formatUnits(balance, token.decimals)} ${token.symbol}, ${formatUnits(feesBalance, 8)}%`);
        }
      }
    }
    return result;
  }, [poolInfo, tokens]);

  const openPool = () => {
    navigate(`/pools/${poolAddress}`);
  };

  return <>
    {!poolInfo && isFetching ? <PoolItemLoading /> :
      <div className="pool-item rounded" onClick={openPool}>
        <div className="pool-coins">
          <PoolCoins coins={poolInfo?.coins!} tokens={tokens} />
        </div>
        <div className="pool-info">
          <h4 className="pool-title">
            <span>{poolInfo?.pool.name}</span>
            <Address address={poolAddress} name={poolInfo?.pool.name} className={'text-[13px]'} />
          </h4>
          <p className="pool-symbol">{poolInfo?.pool.symbol}</p>
        </div>
        <div className="pool-amounts ml-auto">
          {poolAmounts.map((a, k) => <div key={k}>{a}</div>)}
        </div>
      </div>}
  </>;
}

export function PoolItemLoading() {
  return <div className="pool-loading">
    <div className="pool-loading-item left">
      <div className="pool-loading-icons pulse-state"></div>
      <div className="pool-loading-content">
        <div className="pool-loading-content-item title pulse-state"></div>
        <div className="pool-loading-content-item description pulse-state"></div>
      </div>
    </div>
    <div className="pool-loading-item right pulse-state min-h-[55px] min-w-[100px]"></div>
  </div>;
}

import { NeonAddress } from '@neonevm/solana-sign';
import { useNavigate } from 'react-router';
import { formatUnits } from 'ethers';
import { useMemo } from 'react';
import { useProxyConnection } from '../../../wallet/ProxyConnection';
import { addresses } from '../../../data';
import { PoolCoins } from '../PoolCoins/PoolCoins';
import { Address } from '../Address/Address';
import './PoolItem.css';
import { poolService } from '../../services/pool.service.ts';

interface Props {
  id: number;
  pool: NeonAddress;
}

export function PoolItem(props: Props) {
  const { pool } = props;
  const { provider } = useProxyConnection();
  const navigate = useNavigate();
  const { stableSwapFactory } = addresses.contracts;

  const { data: poolInfo, isFetching } = poolService.poolInfo(provider, stableSwapFactory, pool!);

  const { data: tokens } = poolService.tokens(provider, poolInfo?.coins ?? []);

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
    navigate(`/pools/${pool}`);
  };

  return <>
    {!poolInfo && isFetching ?
      <div className="pool-loading"></div> :
      <div className="pool-item rounded" onClick={openPool}>
        <div className="pool-coins">
          <PoolCoins coins={poolInfo?.coins!} tokens={tokens} />
        </div>
        <div className="pool-info">
          <h4 className="pool-title">
            <span>{poolInfo?.pool.name}</span>
            <Address address={pool} name={poolInfo?.pool.name} className={'text-[13px]'} />
          </h4>
          <p className="pool-symbol">{poolInfo?.pool.symbol}</p>
        </div>
        <div className="pool-amounts ml-auto">
          {poolAmounts.map((a, k) => <div key={k}>{a}</div>)}
        </div>
      </div>}
  </>;
}

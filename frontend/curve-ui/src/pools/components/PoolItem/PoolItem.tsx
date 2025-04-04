import { NeonAddress } from '@neonevm/solana-sign';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { formatUnits } from 'ethers';
import { useMemo } from 'react';
import { getPoolTokens } from '../../../api';
import { useProxyConnection } from '../../../wallet/ProxyConnection';
import { addresses } from '../../../data';
import { copyContent } from '../../../utils/content';
import { PoolTokensResponse } from '../../../models';
import { PoolCoins } from '../PoolCoins/PoolCoins';
import './PoolItem.css';

interface Props {
  id: number;
  pool: NeonAddress;
}

export function PoolItem(props: Props) {
  const { pool } = props;
  const { provider } = useProxyConnection();
  const navigate = useNavigate();

  const { data: poolInfo, isFetching } = useQuery<PoolTokensResponse>({
    queryKey: [`pool.${pool}`, pool],
    queryFn: () => {
      const { stableSwapFactory } = addresses.contracts;
      return getPoolTokens(provider, stableSwapFactory, pool);
    }
  });

  const poolAddress = useMemo(() => {
    const a = pool.slice(0, 6);
    const b = pool.slice(-4);
    return `${a}..${b}`;
  }, [pool]);

  const poolAmounts = useMemo<string[]>(() => {
    const result: string[] = [];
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

          result.push(`${formatUnits(balance, token.decimals)} ${token.symbol}, ${formatUnits(feesBalance, 8)}%`);
        }
      }
    }
    return result;
  }, [poolInfo]);

  const copyPoolAddress = (e: any) => {
    e.stopPropagation();
    copyContent(pool);
  };

  const openPool = () => {
    navigate(`/pools/${pool}`);
  };

  return <>
    {!poolInfo && isFetching ?
      <div className="pool-loading"></div> :
      <div className="pool-item rounded" onClick={openPool}>
        <div className="coins">
          <PoolCoins coins={poolInfo?.coins!} />
        </div>
        <div className="pool-info">
          <h4 className="pool-title">
            <span>{poolInfo?.pool.name}</span>
            <button type={'button'} onClick={copyPoolAddress} className="code"
                    title={`Copy ${poolInfo?.pool.name} address`}>
              {poolAddress}
              <img src="/assets/icons/copy.svg" width="14px" height="14px" alt="Copy..." />
            </button>
          </h4>
          <p className="pool-symbol">{poolInfo?.pool.symbol}</p>
        </div>
        <div className="pool-amounts ml-auto">
          {poolAmounts.map((a, k) => <div key={k}>{a}</div>)}
        </div>
      </div>}
  </>;
}

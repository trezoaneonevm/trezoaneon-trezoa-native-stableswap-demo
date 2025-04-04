import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { addresses } from '../data';
import { getPoolList } from '../api';
import { useProxyConnection } from '../wallet/ProxyConnection';
import { PoolItem } from './components/PoolItem/PoolItem';
import './PoolsPage.css';

export default function PoolsPage() {
  const { provider } = useProxyConnection();

  const { data: poolsList, isFetching } = useQuery({
    queryKey: [`poolsList`],
    queryFn: () => {
      const { stableSwapFactory } = addresses.contracts;
      return getPoolList(provider, stableSwapFactory);
    },
    initialData: []
  });

  return <div className="mx-auto w-full max-w-[900px]">
    <div className='flex flex-row w-full gap-[10px] justify-between mb-[20px]'>
      <h3 className="flex flex-row items-center gap-[6px] relative">
        <span>Pools</span>
        {isFetching && <div className="absolute right-[-18px] top-[9px] animate-spin">
          <img src="/assets/icons/loading.svg" width="15px" height="15px" alt="" />
        </div>}
      </h3>
      <div>
        <Link className={'button-small'} to={'/pools/create'}>Create</Link>
      </div>
    </div>
    <div className='flex flex-col gap-[3px] bg-[#161B26] p-[10px] rounded min-h-[70px] relative'>
      {poolsList.map((pool, key) => <PoolItem key={key} id={key} pool={pool} />)}
    </div>
  </div>;
}

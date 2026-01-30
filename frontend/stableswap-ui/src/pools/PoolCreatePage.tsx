import { TransactionData } from '@neonevm/trezoa-sign';
import { useMemo } from 'react';
import { Contract } from 'ethers';
import { PoolForm } from './components/PoolForm/PoolForm';
import { StableSwapPoolFormData } from '../models';
import { curveStableSwapFactoryAbi } from '../data';
import { useProxyConnection } from '../wallet/ProxyConnection';
import { createStableSwapPoolData } from '../api';
import { poolService } from './services/pool.service';

export default function PoolCreatePage() {
  const { provider, solanaUser } = useProxyConnection();
  const { data: addresses } = poolService.addresses();

  const stableSwapFactoryContract = useMemo(() => {
    if (addresses) {
      return new Contract(addresses.contracts.stableSwapFactory, curveStableSwapFactoryAbi, provider);
    }
  }, [addresses, provider]);

  const poolDataMethod = (data: StableSwapPoolFormData): TransactionData[] => {
    const createData = createStableSwapPoolData(stableSwapFactoryContract!, solanaUser.neonWallet, data);
    return [createData];
  };
  return <div className="flex flex-col flex-grow items-center justify-center">
    <div className={'max-w-[624px]'}>
      <h3 className={'mb-[20px]'}>Create new pool</h3>
      <PoolForm dataMethod={poolDataMethod}></PoolForm>
    </div>
  </div>;
}

import { useMemo } from 'react';
import { PoolTokenFeeInfo } from '../../../models';
import { tokenIcons } from '../../../data';
import './PoolTokenFee.css';
import { Address } from '../Address/Address.tsx';

export function PoolTokenFee(props: { token: PoolTokenFeeInfo }) {
  const { token } = props;

  const tokenIcon = useMemo(() => {
    const symbol = token.token?.symbol.toLowerCase();
    const icon = symbol && Object.prototype.hasOwnProperty.call(tokenIcons, symbol!) ? tokenIcons[symbol] : 'token.svg';
    return `/tokens/${icon}`;
  }, [token]);

  return <>
    <div className="flex flex-row items-center justify-between gap-[8px]">
      <div className="flex flex-row items-center gap-[8px]">
        <div className="token-icon">
          <img src={tokenIcon} width="42px" height="42px" alt={token?.token.name} />
        </div>
        <div className={'flex flex-col gap-[2px]'}>
          <h4 className="token-name">
            <span>{token?.token.name}</span>
            <Address className={'text-[12px]'} address={token.token.address} />
          </h4>
          <p className="token-symbol">{token?.token.symbol}</p>
        </div>
      </div>
      <div className={'flex flex-row items-center gap-[10px]'}>
        <span>{token.balance}</span>
        <span>{token.fee}</span>
      </div>
    </div>
  </>;
}

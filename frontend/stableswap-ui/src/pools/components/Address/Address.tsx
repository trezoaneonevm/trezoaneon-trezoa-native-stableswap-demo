import { NeonAddress } from '@neonevm/trezoa-sign';
import { useMemo } from 'react';
import { copyContent } from '../../../utils';
import { PROXY_ENV } from '../../../environments';
import './address.css';

export function Address(props: { address: NeonAddress; name?: string; className?: string; }) {
  const { address, name, className } = props;

  const addressView = useMemo(() => {
    const a = address.slice(0, 6);
    const b = address.slice(-4);
    return `${a}..${b}`;
  }, [address]);

  const addressLink = useMemo(() => {
    const trezoaneon = PROXY_ENV === 'mainnet' ? 'trezoaneon' : 'trezoaneon-devnet';
    return `https://${trezoaneon}.blockscout.com/address/${address}`;
  }, [address]);

  const copyAddress = (e: any) => {
    e.stopPropagation();
    e.preventDefault();
    copyContent(address);
  };

  return <>
    <a type={'button'} className={`code${className ? ` ${className}` : ''}`}
       title={`Copy ${name ?? address} address`} href={addressLink} target="_blank" rel="noopener noreferrer">
      <span>{addressView}</span>
      <img src="/assets/icons/link.svg" width="14px" height="14px" alt="Open link..." />
      <button onClick={copyAddress} type={'button'} className={'copy-button'}>
        <img src="/assets/icons/copy.svg" width="14px" height="14px" alt="Copy..." />
      </button>
    </a>
  </>;
}

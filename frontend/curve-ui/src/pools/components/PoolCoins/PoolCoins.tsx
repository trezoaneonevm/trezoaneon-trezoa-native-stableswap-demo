import { NeonAddress } from '@neonevm/solana-sign';
import { useEffect, useState } from 'react';
import { CSPLToken } from '../../../models';
import { tokenIcons } from '../../../data';
import './PoolCoins.css';

interface PoolCoinsProps {
  coins: NeonAddress[];
  tokens: CSPLToken[];
}

export function PoolCoins(props: PoolCoinsProps) {
  const { coins, tokens } = props;
  const [data, setData] = useState<CSPLToken[]>([]);

  const tokenIcon = (token: CSPLToken) => {
    const symbol = token.symbol.toLowerCase();
    const icon = Object.prototype.hasOwnProperty.call(tokenIcons, symbol) ? tokenIcons[symbol] : 'token.svg';
    return `/tokens/${icon}`;
  };

  useEffect(() => {
    if (coins?.length > 0 && tokens?.length > 0) {
      const result: CSPLToken[] = [];
      for (const coin of coins) {
        const id = tokens.findIndex(i => i.address === coin);
        if (id > -1) {
          result.push(tokens[id]);
        }
      }
      setData(result);
    }
  }, [coins, tokens]);

  return <div className="coin-icons">
    {data.map((t, k) =>
      <img src={tokenIcon(t)} alt={t.symbol} title={t.name} key={k} className="coin-icon"
           width="24px" height="24px" />)}
  </div>;
}

import { NavLink } from 'react-router';

export function Navigate() {
  return <>
    <nav className={`flex flex-row gap-[8px]`}>
      <NavLink to={`/swap`}>Swap</NavLink>
      <NavLink to={`/pools`}>Pools</NavLink>
    </nav>
  </>;
}

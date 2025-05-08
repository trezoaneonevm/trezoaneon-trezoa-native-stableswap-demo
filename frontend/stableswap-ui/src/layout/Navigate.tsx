import { NavLink } from 'react-router';

export function Navigate() {
  return <>
    <nav className={`navigate-menu`}>
      {/*<NavLink to={`/swap`}>Swap</NavLink>*/}
      <NavLink to={`/pools`}>Pools</NavLink>
    </nav>
  </>;
}

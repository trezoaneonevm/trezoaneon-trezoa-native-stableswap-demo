import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { lazy } from 'react';
import Layout from '../layout/Layout';
import ErrorPage from './ErrorPage';
import { PoolDepositForm } from '../pools/components/PoolDepositForm/PoolDepositForm.tsx';
import { PoolWithdrawForm } from '../pools/components/PoolWithdrawForm/PoolWithdrawForm.tsx';
import { PoolSwapForm } from '../pools/components/PoolSwapForm/PoolSwapForm.tsx';
import './App.css';

export const SwapPage = lazy(() => {
  return import('../swap/SwapPage').catch(() => ({
    default: () => <ErrorPage />
  }));
});

export const PoolsPage = lazy(() => {
  return import('../pools/PoolsPage').catch(() => ({
    default: () => <ErrorPage />
  }));
});

export const PoolCreatePage = lazy(() => {
  return import('../pools/PoolCreatePage').catch(() => ({
    default: () => <ErrorPage />
  }));
});

export const PoolPage = lazy(() => {
  return import('../pools/PoolPage').catch(() => ({
    default: () => <ErrorPage />
  }));
});

function App() {
  return <>
    <BrowserRouter>
      <Layout>
        <Routes>
          {/*<Route path={`/swap`} element={<SwapPage />} />*/}
          <Route path={`/pools`} element={<PoolsPage />} />
          <Route path={`/pools/create`} element={<PoolCreatePage />} />
          <Route path={`/pools/:poolAddress`} element={<PoolPage/>}>
            <Route path={`deposit`} element={<PoolDepositForm />} />
            <Route path={`withdraw`} element={<PoolWithdrawForm />} />
            <Route path={`swap`} element={<PoolSwapForm />} />
            <Route path={``} element={<Navigate to={`deposit`} replace={true} />} />
          </Route>
          <Route path={`/`} element={<Navigate to={`/pools`} replace={true} />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  </>;
}

export default App;

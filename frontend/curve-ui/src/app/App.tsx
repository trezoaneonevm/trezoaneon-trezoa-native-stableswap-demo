import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import Layout from '../layout/Layout';
import './App.css';
import { SwapPage } from '../swap/SwapPage.tsx';
import { PoolsPage } from '../pools/PoolsPage.tsx';

function App() {
  return <>
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path={`/swap`} element={<SwapPage />} />
          <Route path={`/pools`} element={<PoolsPage />} />
          <Route path={`/`} element={<Navigate to={`/swap`} />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  </>;
}

export default App;

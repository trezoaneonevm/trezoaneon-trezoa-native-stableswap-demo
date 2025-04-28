import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SolanaWalletProvider } from './wallet/WalletProvider';
import App from './app/App';
import './styles/index.css';
import './styles/forms.css';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 6e4,
      queryFn: () => {
      }
    }
  }
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <SolanaWalletProvider>
        <App />
      </SolanaWalletProvider>
    </QueryClientProvider>
  </StrictMode>
);

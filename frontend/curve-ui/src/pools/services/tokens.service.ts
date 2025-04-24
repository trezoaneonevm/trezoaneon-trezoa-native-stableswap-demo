import { useMutation, useQuery, UseQueryResult } from '@tanstack/react-query';
import { PublicKey } from '@solana/web3.js';
import { AIRDROP_URL, PROXY_ENV } from '../../environments';
import { getTokensList, lastAridropTransactionState, tokenAirdropTransaction } from '../../api';
import { CSPLToken, TokensList } from '../../models';

export const enum TokensServiceKey {
  addresses = 'addresses',
  airdrop = 'airdrop',
  state = 'state',
}

export class TokensService {
  apiUrl = `${AIRDROP_URL}/api/v1`;

  tokensList(): UseQueryResult<TokensList> {
    return useQuery<TokensList>({
      queryKey: [TokensServiceKey.addresses],
      queryFn: () => getTokensList(PROXY_ENV),
      retry: false
    });
  }

  airdropTransaction(wallet: PublicKey, token: CSPLToken, amount: number) {
    return useMutation({
      mutationKey: [TokensServiceKey.airdrop],
      mutationFn: () => tokenAirdropTransaction(wallet, token, PROXY_ENV, amount)
    });
  }

  airdropTransactionState(publicKey: PublicKey, token: CSPLToken) {
    return useMutation({
      mutationKey: [TokensServiceKey.state],
      mutationFn: () => lastAridropTransactionState(publicKey, token, PROXY_ENV)
    });
  }
}

export const tokensService = new TokensService();

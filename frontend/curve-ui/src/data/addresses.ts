import { TokensList } from '../models';

export const addresses: TokensList = {
  'contracts': {
    'stableSwapFactory': '0xFc607E9691063569682B4b259FD013a6bB0D86BC',
    'stableSwapPool': '0x496d7ecf6179CE4742f343243A1DDF429f2FaF30',
    'erc20ForSPLFactory': '0xb3063156342af198FcB66E519d4025D363f3C0Ab'
  },
  'tokens': [
    {
      'address': '0xf06F9269CcD6e9fe8E2338B4b4BF1Ef7886A5Cf3',
      'address_spl': 'GKQqpLgVF9CbjYD72LHEfypJkpyWemRN41o8DdpKzDSN',
      'name': 'Token A',
      'symbol': 'A',
      'decimals': 9
    },
    {
      'address': '0xeb9092bc7521a2f9a6644b426334825d390ad97f',
      'address_spl': '95GKNPxzHpZ3HwGMu8tHxE9pdEen3w1Ev66gFXKYGdU7',
      'name': 'Token B',
      'symbol': 'B',
      'decimals': 6
    },
    {
      'address': '0x6fEddBa08ec5c86A6Ad252129fB584ea60C1F225',
      'address_spl': 'AmKtLQ6k1ZohESaTkadXrcYRnVrPm74YRmrVKyyn316r',
      'name': 'Token C',
      'symbol': 'C',
      'decimals': 3
    }
  ],
  'airdrop': [
    'GKQqpLgVF9CbjYD72LHEfypJkpyWemRN41o8DdpKzDSN',
    '95GKNPxzHpZ3HwGMu8tHxE9pdEen3w1Ev66gFXKYGdU7',
    'AmKtLQ6k1ZohESaTkadXrcYRnVrPm74YRmrVKyyn316r'
  ]
};

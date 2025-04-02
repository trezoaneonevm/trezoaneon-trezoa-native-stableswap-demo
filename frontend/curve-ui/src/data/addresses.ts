import { TokensList } from '../models';

export const addresses: TokensList = {
  'contracts': {
    'stableSwapFactory': '0x38E5320E35B6181c84f3Bb28fF2D241De9e5c19a',
    'stableSwapPool': '0x41B96584565b628083AA77d8cF41c6829FDa435C',
    'erc20ForSPLFactory': '0x8e94A064D51cD48A93752bC5f2Ee01A599d92705'
  },
  'tokens': [
    {
      'address': '0x6671C238bd6424c7C6c172c2AcbB3f905e1cb6F6',
      'address_spl': 'BV3okLJHte1iz6EntPo96jDqrv9Ah5K3iktxHqL2GxeJ',
      'name': 'Token A',
      'symbol': 'A',
      'decimals': 9
    },
    {
      'address': '0x6C0299c935499eFF3c1CC0d9691b65af599ffE32',
      'address_spl': 'GXQb5s5PPvWMBpLFAALMs5ThxLBSvXscp4LcQCnT1RSN',
      'name': 'Token B',
      'symbol': 'B',
      'decimals': 6
    },
    {
      'address': '0x0254165769a774b329c5D2A88beF6ba8aFa6e29A',
      'address_spl': 'DDiAmRmUKVoqJoFpkvEgVk6BpDUHu38aHpmDExRcoFMv',
      'name': 'Token C',
      'symbol': 'C',
      'decimals': 3
    }
  ],
  'airdrop': [
    'BV3okLJHte1iz6EntPo96jDqrv9Ah5K3iktxHqL2GxeJ',
    'GXQb5s5PPvWMBpLFAALMs5ThxLBSvXscp4LcQCnT1RSN',
    'DDiAmRmUKVoqJoFpkvEgVk6BpDUHu38aHpmDExRcoFMv'
  ]
};

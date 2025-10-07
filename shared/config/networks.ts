import { NetworkConfig } from '../types/web3';

// Supported Networks Configuration
export const SUPPORTED_NETWORKS: Record<number, NetworkConfig> = {
  // Ethereum Mainnet
  1: {
    chainId: 1,
    name: 'Ethereum Mainnet',
    shortName: 'ethereum',
    nativeCurrency: {
      name: 'Ether',
      symbol: 'ETH',
      decimals: 18
    },
    rpcUrls: [
      `https://eth-mainnet.g.alchemy.com/v2/${process.env.NEXT_PUBLIC_ALCHEMY_API_KEY}`,
      'https://ethereum.publicnode.com',
      'https://rpc.ankr.com/eth'
    ],
    blockExplorerUrls: ['https://etherscan.io'],
    iconUrl: 'https://cryptologos.cc/logos/ethereum-eth-logo.svg',
    isTestnet: false
  },

  // Ethereum Sepolia Testnet
  11155111: {
    chainId: 11155111,
    name: 'Sepolia Testnet',
    shortName: 'sepolia',
    nativeCurrency: {
      name: 'Sepolia Ether',
      symbol: 'ETH',
      decimals: 18
    },
    rpcUrls: [
      `https://eth-sepolia.g.alchemy.com/v2/${process.env.NEXT_PUBLIC_ALCHEMY_API_KEY}`,
      'https://rpc.sepolia.org',
      'https://ethereum-sepolia.publicnode.com'
    ],
    blockExplorerUrls: ['https://sepolia.etherscan.io'],
    iconUrl: 'https://cryptologos.cc/logos/ethereum-eth-logo.svg',
    isTestnet: true
  },

  // Arbitrum One
  42161: {
    chainId: 42161,
    name: 'Arbitrum One',
    shortName: 'arbitrum',
    nativeCurrency: {
      name: 'Ether',
      symbol: 'ETH',
      decimals: 18
    },
    rpcUrls: [
      `https://arb-mainnet.g.alchemy.com/v2/${process.env.NEXT_PUBLIC_ALCHEMY_API_KEY}`,
      'https://arbitrum.publicnode.com',
      'https://rpc.ankr.com/arbitrum'
    ],
    blockExplorerUrls: ['https://arbiscan.io'],
    iconUrl: 'https://cryptologos.cc/logos/arbitrum-arb-logo.svg',
    isTestnet: false
  },

  // Arbitrum Sepolia Testnet
  421614: {
    chainId: 421614,
    name: 'Arbitrum Sepolia',
    shortName: 'arbitrum-sepolia',
    nativeCurrency: {
      name: 'Ether',
      symbol: 'ETH',
      decimals: 18
    },
    rpcUrls: [
      `https://arb-sepolia.g.alchemy.com/v2/${process.env.NEXT_PUBLIC_ALCHEMY_API_KEY}`,
      'https://sepolia-rollup.arbitrum.io/rpc',
      'https://arbitrum-sepolia.publicnode.com'
    ],
    blockExplorerUrls: ['https://sepolia.arbiscan.io'],
    iconUrl: 'https://cryptologos.cc/logos/arbitrum-arb-logo.svg',
    isTestnet: true
  },

  // Polygon Mainnet
  137: {
    chainId: 137,
    name: 'Polygon Mainnet',
    shortName: 'polygon',
    nativeCurrency: {
      name: 'MATIC',
      symbol: 'MATIC',
      decimals: 18
    },
    rpcUrls: [
      `https://polygon-mainnet.g.alchemy.com/v2/${process.env.NEXT_PUBLIC_ALCHEMY_API_KEY}`,
      'https://polygon.rpc.thirdweb.com',
      'https://rpc.ankr.com/polygon'
    ],
    blockExplorerUrls: ['https://polygonscan.com'],
    iconUrl: 'https://cryptologos.cc/logos/polygon-matic-logo.svg',
    isTestnet: false
  },

  // Polygon Mumbai Testnet
  80001: {
    chainId: 80001,
    name: 'Polygon Mumbai',
    shortName: 'mumbai',
    nativeCurrency: {
      name: 'MATIC',
      symbol: 'MATIC',
      decimals: 18
    },
    rpcUrls: [
      `https://polygon-mumbai.g.alchemy.com/v2/${process.env.NEXT_PUBLIC_ALCHEMY_API_KEY}`,
      'https://rpc.ankr.com/polygon_mumbai',
      'https://polygon-mumbai.publicnode.com'
    ],
    blockExplorerUrls: ['https://mumbai.polygonscan.com'],
    iconUrl: 'https://cryptologos.cc/logos/polygon-matic-logo.svg',
    isTestnet: true
  },

  // Optimism Mainnet
  10: {
    chainId: 10,
    name: 'Optimism',
    shortName: 'optimism',
    nativeCurrency: {
      name: 'Ether',
      symbol: 'ETH',
      decimals: 18
    },
    rpcUrls: [
      `https://opt-mainnet.g.alchemy.com/v2/${process.env.NEXT_PUBLIC_ALCHEMY_API_KEY}`,
      'https://optimism.publicnode.com',
      'https://rpc.ankr.com/optimism'
    ],
    blockExplorerUrls: ['https://optimistic.etherscan.io'],
    iconUrl: 'https://cryptologos.cc/logos/optimism-ethereum-op-logo.svg',
    isTestnet: false
  },

  // Base Mainnet
  8453: {
    chainId: 8453,
    name: 'Base',
    shortName: 'base',
    nativeCurrency: {
      name: 'Ether',
      symbol: 'ETH',
      decimals: 18
    },
    rpcUrls: [
      `https://base-mainnet.g.alchemy.com/v2/${process.env.NEXT_PUBLIC_ALCHEMY_API_KEY}`,
      'https://base.publicnode.com',
      'https://base.rpc.thirdweb.com'
    ],
    blockExplorerUrls: ['https://basescan.org'],
    iconUrl: 'https://cryptologos.cc/logos/base-base-logo.svg',
    isTestnet: false
  }
};

// Default network (Arbitrum Sepolia for development)
export const DEFAULT_NETWORK = SUPPORTED_NETWORKS[421614];

// Get network configuration by chain ID
export function getNetworkConfig(chainId: number): NetworkConfig | null {
  return SUPPORTED_NETWORKS[chainId] || null;
}

// Get all supported networks
export function getAllNetworks(): NetworkConfig[] {
  return Object.values(SUPPORTED_NETWORKS);
}

// Get mainnet networks only
export function getMainnetNetworks(): NetworkConfig[] {
  return getAllNetworks().filter(network => !network.isTestnet);
}

// Get testnet networks only
export function getTestnetNetworks(): NetworkConfig[] {
  return getAllNetworks().filter(network => network.isTestnet);
}

// Check if a chain ID is supported
export function isSupportedNetwork(chainId: number): boolean {
  return chainId in SUPPORTED_NETWORKS;
}

// Get RPC URL for a specific network
export function getRpcUrl(chainId: number): string {
  const network = getNetworkConfig(chainId);
  return network?.rpcUrls[0] || '';
}

// Get block explorer URL for a specific network
export function getBlockExplorerUrl(chainId: number): string {
  const network = getNetworkConfig(chainId);
  return network?.blockExplorerUrls[0] || '';
}

// Common token addresses for each network
export const COMMON_TOKENS: Record<number, Record<string, string>> = {
  // Ethereum Mainnet
  1: {
    USDC: '0xA0b86a33E6441E6C673A4C5e8b5b8e8e8e8e8e8e',
    USDT: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
    DAI: '0x6B175474E89094C44Da98b954EedeAC495271d0F',
    WETH: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2'
  },
  
  // Arbitrum One
  42161: {
    USDC: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
    USDT: '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9',
    DAI: '0xDA10009cBd5D07dd0CeCc66161FC93D7c9000da1',
    WETH: '0x82aF49447D8a07e3bd95BD0d56f35241523fBab1',
    ARB: '0x912CE59144191C1204E64559FE8253a0e49E6548'
  },
  
  // Arbitrum Sepolia
  421614: {
    USDC: '0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d',
    WETH: '0x980B62Da83eFf3D4576C647993b0c1D7faf17c73'
  },
  
  // Polygon Mainnet
  137: {
    USDC: '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174',
    USDT: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
    DAI: '0x8f3Cf7ad23Cd3CaDbD9735AFf958023239c6A063',
    WMATIC: '0x0d500B1d8E8eF31E21C99d1Db9A6444d3ADf1270',
    WETH: '0x7ceB23fD6bC0adD59E62ac25578270cFf1b9f619'
  },
  
  // Optimism
  10: {
    USDC: '0x7F5c764cBc14f9669B88837ca1490cCa17c31607',
    USDT: '0x94b008aA00579c1307B0EF2c499aD98a8ce58e58',
    DAI: '0xDA10009cBd5D07dd0CeCc66161FC93D7c9000da1',
    WETH: '0x4200000000000000000000000000000000000006',
    OP: '0x4200000000000000000000000000000000000042'
  },
  
  // Base
  8453: {
    USDC: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
    WETH: '0x4200000000000000000000000000000000000006'
  }
};

// Get common tokens for a specific network
export function getCommonTokens(chainId: number): Record<string, string> {
  return COMMON_TOKENS[chainId] || {};
}

// Alchemy-specific configurations
export const ALCHEMY_NETWORKS: Record<number, string> = {
  1: 'eth-mainnet',
  11155111: 'eth-sepolia',
  42161: 'arb-mainnet',
  421614: 'arb-sepolia',
  137: 'polygon-mainnet',
  80001: 'polygon-mumbai',
  10: 'opt-mainnet',
  8453: 'base-mainnet'
};

// Get Alchemy network name
export function getAlchemyNetworkName(chainId: number): string | null {
  return ALCHEMY_NETWORKS[chainId] || null;
}

// Build Alchemy RPC URL
export function buildAlchemyRpcUrl(chainId: number, apiKey?: string): string {
  const networkName = getAlchemyNetworkName(chainId);
  const key = apiKey || process.env.NEXT_PUBLIC_ALCHEMY_API_KEY;
  
  if (!networkName || !key) {
    throw new Error(`Unsupported network or missing API key for chain ${chainId}`);
  }
  
  return `https://${networkName}.g.alchemy.com/v2/${key}`;
}

// Gas configuration for different networks
export const GAS_CONFIGS: Record<number, {
  maxFeePerGas: bigint;
  maxPriorityFeePerGas: bigint;
  gasLimit: bigint;
}> = {
  1: {
    maxFeePerGas: 30_000_000_000n, // 30 gwei
    maxPriorityFeePerGas: 2_000_000_000n, // 2 gwei
    gasLimit: 21_000n
  },
  42161: {
    maxFeePerGas: 1_000_000_000n, // 1 gwei
    maxPriorityFeePerGas: 100_000_000n, // 0.1 gwei
    gasLimit: 21_000n
  },
  421614: {
    maxFeePerGas: 1_000_000_000n, // 1 gwei
    maxPriorityFeePerGas: 100_000_000n, // 0.1 gwei
    gasLimit: 21_000n
  },
  137: {
    maxFeePerGas: 50_000_000_000n, // 50 gwei
    maxPriorityFeePerGas: 30_000_000_000n, // 30 gwei
    gasLimit: 21_000n
  },
  10: {
    maxFeePerGas: 1_000_000_000n, // 1 gwei
    maxPriorityFeePerGas: 100_000_000n, // 0.1 gwei
    gasLimit: 21_000n
  },
  8453: {
    maxFeePerGas: 1_000_000_000n, // 1 gwei
    maxPriorityFeePerGas: 100_000_000n, // 0.1 gwei
    gasLimit: 21_000n
  }
};

// Get gas configuration for a specific network
export function getGasConfig(chainId: number) {
  return GAS_CONFIGS[chainId] || GAS_CONFIGS[1]; // Default to Ethereum mainnet
}
import { Address, Hash, Hex, formatUnits, parseUnits, isAddress as viemIsAddress } from 'viem';
import { TokenInfo, NetworkConfig, GasPrice } from '../types/web3';

// Address Utilities
export function isValidAddress(address: string): address is Address {
  return viemIsAddress(address);
}

export function shortenAddress(address: Address, chars = 4): string {
  if (!isValidAddress(address)) return '';
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}

export function compareAddresses(a: string, b: string): boolean {
  if (!isValidAddress(a) || !isValidAddress(b)) return false;
  return a.toLowerCase() === b.toLowerCase();
}

export function normalizeAddress(address: string): Address | null {
  if (!isValidAddress(address)) return null;
  return address.toLowerCase() as Address;
}

// Token Utilities
export function formatTokenAmount(
  amount: bigint,
  decimals: number,
  displayDecimals = 4
): string {
  const formatted = formatUnits(amount, decimals);
  const num = parseFloat(formatted);
  
  if (num === 0) return '0';
  if (num < 0.0001) return '< 0.0001';
  
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: displayDecimals
  });
}

export function parseTokenAmount(amount: string, decimals: number): bigint {
  try {
    return parseUnits(amount, decimals);
  } catch (error) {
    throw new Error(`Invalid token amount: ${amount}`);
  }
}

export function calculateTokenValue(
  balance: bigint,
  decimals: number,
  priceUsd: number
): number {
  const formattedBalance = parseFloat(formatUnits(balance, decimals));
  return formattedBalance * priceUsd;
}

export function getTokenDisplayName(token: TokenInfo): string {
  return token.symbol || token.name || 'Unknown Token';
}

// Transaction Utilities
export function generateNonce(): string {
  return Math.random().toString(36).substring(2, 15) + 
         Math.random().toString(36).substring(2, 15);
}

export function createSignatureMessage(
  address: Address,
  nonce: string,
  timestamp: number,
  chainId: number
): string {
  return `Sign this message to authenticate with your wallet.

Address: ${address}
Nonce: ${nonce}
Timestamp: ${timestamp}
Chain ID: ${chainId}

This request will not trigger any blockchain transaction or cost any gas fees.`;
}

export function isValidSignature(signature: string): signature is Hex {
  return /^0x[a-fA-F0-9]{130}$/.test(signature);
}

export function extractTransactionHash(receipt: any): Hash | null {
  if (receipt?.transactionHash && /^0x[a-fA-F0-9]{64}$/.test(receipt.transactionHash)) {
    return receipt.transactionHash as Hash;
  }
  return null;
}

// Gas Utilities
export function formatGasPrice(gasPrice: bigint, unit: 'wei' | 'gwei' = 'gwei'): string {
  if (unit === 'gwei') {
    const gwei = formatUnits(gasPrice, 9);
    return `${parseFloat(gwei).toFixed(2)} Gwei`;
  }
  return `${gasPrice.toString()} Wei`;
}

export function calculateGasCost(
  gasUsed: bigint,
  gasPrice: bigint,
  nativeTokenPrice?: number
): { eth: string; usd?: string } {
  const ethCost = formatUnits(gasUsed * gasPrice, 18);
  const result: { eth: string; usd?: string } = {
    eth: `${parseFloat(ethCost).toFixed(6)} ETH`
  };
  
  if (nativeTokenPrice) {
    const usdCost = parseFloat(ethCost) * nativeTokenPrice;
    result.usd = `$${usdCost.toFixed(2)}`;
  }
  
  return result;
}

export function estimateGasPrice(
  currentGasPrice: GasPrice,
  priority: 'slow' | 'standard' | 'fast' | 'instant' = 'standard'
): bigint {
  return currentGasPrice[priority];
}

// Network Utilities
export function getNetworkName(chainId: number): string {
  const networks: Record<number, string> = {
    1: 'Ethereum Mainnet',
    5: 'Goerli Testnet',
    11155111: 'Sepolia Testnet',
    137: 'Polygon Mainnet',
    80001: 'Polygon Mumbai',
    42161: 'Arbitrum One',
    421613: 'Arbitrum Goerli',
    421614: 'Arbitrum Sepolia',
    10: 'Optimism',
    420: 'Optimism Goerli',
    8453: 'Base',
    84531: 'Base Goerli'
  };
  
  return networks[chainId] || `Chain ${chainId}`;
}

export function isTestnet(chainId: number): boolean {
  const testnets = [5, 11155111, 80001, 421613, 421614, 420, 84531];
  return testnets.includes(chainId);
}

export function getExplorerUrl(
  chainId: number,
  hash: Hash,
  type: 'tx' | 'address' | 'block' = 'tx'
): string {
  const explorers: Record<number, string> = {
    1: 'https://etherscan.io',
    5: 'https://goerli.etherscan.io',
    11155111: 'https://sepolia.etherscan.io',
    137: 'https://polygonscan.com',
    80001: 'https://mumbai.polygonscan.com',
    42161: 'https://arbiscan.io',
    421613: 'https://goerli.arbiscan.io',
    421614: 'https://sepolia.arbiscan.io',
    10: 'https://optimistic.etherscan.io',
    420: 'https://goerli-optimism.etherscan.io',
    8453: 'https://basescan.org',
    84531: 'https://goerli.basescan.org'
  };
  
  const baseUrl = explorers[chainId] || 'https://etherscan.io';
  
  switch (type) {
    case 'tx':
      return `${baseUrl}/tx/${hash}`;
    case 'address':
      return `${baseUrl}/address/${hash}`;
    case 'block':
      return `${baseUrl}/block/${hash}`;
    default:
      return `${baseUrl}/tx/${hash}`;
  }
}

// Time Utilities
export function formatTimestamp(timestamp: number): string {
  return new Date(timestamp * 1000).toLocaleString();
}

export function getTimeAgo(timestamp: number): string {
  const now = Date.now();
  const diff = now - (timestamp * 1000);
  
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
  if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  return `${seconds} second${seconds > 1 ? 's' : ''} ago`;
}

export function isExpired(timestamp: number): boolean {
  return Date.now() > (timestamp * 1000);
}

// Validation Utilities
export function validateTokenAmount(
  amount: string,
  decimals: number,
  maxAmount?: bigint
): { valid: boolean; error?: string } {
  try {
    const parsed = parseTokenAmount(amount, decimals);
    
    if (parsed <= 0n) {
      return { valid: false, error: 'Amount must be greater than 0' };
    }
    
    if (maxAmount && parsed > maxAmount) {
      return { valid: false, error: 'Amount exceeds maximum allowed' };
    }
    
    return { valid: true };
  } catch (error) {
    return { valid: false, error: 'Invalid amount format' };
  }
}

export function validateSessionKeyPermissions(
  permissions: any[]
): { valid: boolean; error?: string } {
  if (!Array.isArray(permissions) || permissions.length === 0) {
    return { valid: false, error: 'At least one permission is required' };
  }
  
  for (const permission of permissions) {
    if (!isValidAddress(permission.target)) {
      return { valid: false, error: 'Invalid target address' };
    }
    
    if (!/^0x[a-fA-F0-9]{8}$/.test(permission.selector)) {
      return { valid: false, error: 'Invalid function selector' };
    }
    
    if (permission.validAfter >= permission.validUntil) {
      return { valid: false, error: 'Invalid validity period' };
    }
  }
  
  return { valid: true };
}

// Error Utilities
export function parseWeb3Error(error: any): { code: number; message: string; data?: any } {
  // Handle different types of Web3 errors
  if (error?.code && error?.message) {
    return {
      code: error.code,
      message: error.message,
      data: error.data
    };
  }
  
  // Handle viem errors
  if (error?.name && error?.message) {
    return {
      code: -1,
      message: error.message,
      data: { name: error.name }
    };
  }
  
  // Handle generic errors
  if (error?.message) {
    return {
      code: -1,
      message: error.message
    };
  }
  
  return {
    code: -1,
    message: 'Unknown error occurred'
  };
}

export function isUserRejectedError(error: any): boolean {
  const message = error?.message?.toLowerCase() || '';
  return (
    message.includes('user rejected') ||
    message.includes('user denied') ||
    message.includes('user cancelled') ||
    error?.code === 4001
  );
}

// Formatting Utilities
export function formatCurrency(
  amount: number,
  currency = 'USD',
  locale = 'en-US'
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
}

export function formatPercentage(
  value: number,
  decimals = 2
): string {
  return `${value.toFixed(decimals)}%`;
}

export function formatLargeNumber(
  num: number,
  decimals = 2
): string {
  if (num >= 1e9) return `${(num / 1e9).toFixed(decimals)}B`;
  if (num >= 1e6) return `${(num / 1e6).toFixed(decimals)}M`;
  if (num >= 1e3) return `${(num / 1e3).toFixed(decimals)}K`;
  return num.toFixed(decimals);
}

// Constants
export const ZERO_ADDRESS: Address = '0x0000000000000000000000000000000000000000';
export const MAX_UINT256 = 2n ** 256n - 1n;
export const NATIVE_TOKEN_ADDRESS: Address = '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE';

// Common function selectors
export const FUNCTION_SELECTORS = {
  TRANSFER: '0xa9059cbb',
  APPROVE: '0x095ea7b3',
  TRANSFER_FROM: '0x23b872dd',
  BALANCE_OF: '0x70a08231',
  ALLOWANCE: '0xdd62ed3e'
} as const;
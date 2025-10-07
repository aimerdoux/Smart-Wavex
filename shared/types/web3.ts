import { Address, Hash, Hex } from 'viem';

// Authentication Types
export interface Web3AuthUser {
  id: string;
  walletAddress: Address;
  smartAccountAddress?: Address;
  email?: string;
  displayName?: string;
  authMethod: 'web2' | 'web3' | 'alchemy';
  isConnected: boolean;
  chainId: number;
}

export interface AuthenticationResult {
  success: boolean;
  user?: Web3AuthUser;
  token?: string;
  error?: string;
}

export interface SignatureVerificationData {
  message: string;
  signature: Hex;
  address: Address;
  nonce: string;
  timestamp: number;
}

// Smart Account Types
export interface SmartAccountConfig {
  address: Address;
  owner: Address;
  chainId: number;
  version: string;
  implementation: Address;
  modules: Address[];
}

export interface SmartAccountOperation {
  target: Address;
  value: bigint;
  data: Hex;
  operation: 0 | 1; // 0 = Call, 1 = DelegateCall
}

export interface UserOperation {
  sender: Address;
  nonce: bigint;
  initCode: Hex;
  callData: Hex;
  callGasLimit: bigint;
  verificationGasLimit: bigint;
  preVerificationGas: bigint;
  maxFeePerGas: bigint;
  maxPriorityFeePerGas: bigint;
  paymasterAndData: Hex;
  signature: Hex;
}

// Session Key Types
export interface SessionKeyPermission {
  target: Address;
  selector: Hex; // 4-byte function selector
  maxValuePerUse: bigint;
  validUntil: number; // Unix timestamp
  validAfter: number; // Unix timestamp
}

export interface SessionKeyData {
  sessionKeyAddress: Address;
  permissions: SessionKeyPermission[];
  validUntil: number;
  validAfter: number;
  sessionId: string;
  smartAccountAddress: Address;
  isActive: boolean;
}

export interface CreateSessionKeyParams {
  smartAccountAddress: Address;
  permissions: SessionKeyPermission[];
  validityPeriod?: number; // in seconds
  sessionName?: string;
}

// Transaction Types
export interface GaslessTransactionParams {
  walletAddress: Address;
  transactions: SmartAccountOperation[];
  type: 'erc20_transfer' | 'contract_call' | 'batch';
  metadata?: {
    tokenAddress?: Address;
    recipient?: Address;
    amount?: string;
    decimals?: number;
  };
}

export interface GaslessTransactionResult {
  success: boolean;
  userOpHash?: Hash;
  transactionHash?: Hash;
  sponsored: boolean;
  gasEstimate?: string;
  error?: string;
}

export interface TransactionStatus {
  status: 'pending' | 'confirmed' | 'failed';
  transactionHash?: Hash;
  blockNumber?: bigint;
  gasUsed?: bigint;
  effectiveGasPrice?: bigint;
  error?: string;
}

// Token Types
export interface TokenInfo {
  address: Address;
  symbol: string;
  name: string;
  decimals: number;
  logoURI?: string;
  chainId: number;
}

export interface TokenBalance {
  token: TokenInfo;
  balance: bigint;
  formattedBalance: string;
  usdValue?: number;
}

export interface TokenTransfer {
  from: Address;
  to: Address;
  value: bigint;
  token: TokenInfo;
  transactionHash: Hash;
  blockNumber: bigint;
  timestamp: number;
}

// NFT Types
export interface NFTMetadata {
  tokenId: string;
  name: string;
  description?: string;
  image?: string;
  imageUrl?: string;
  attributes?: Array<{
    trait_type: string;
    value: string | number;
  }>;
  external_url?: string;
}

export interface NFTCollection {
  address: Address;
  name: string;
  symbol: string;
  description?: string;
  imageUrl?: string;
  externalUrl?: string;
  totalSupply?: bigint;
  chainId: number;
}

export interface NFTAsset {
  tokenId: string;
  contractAddress: Address;
  collection: NFTCollection;
  metadata: NFTMetadata;
  owner: Address;
  tokenUri?: string;
  lastTransfer?: {
    from: Address;
    to: Address;
    transactionHash: Hash;
    timestamp: number;
  };
}

// DeFi Types
export interface SwapParams {
  tokenIn: Address;
  tokenOut: Address;
  amountIn: bigint;
  amountOutMin: bigint;
  recipient: Address;
  deadline: number;
  slippageTolerance: number; // in basis points (100 = 1%)
}

export interface SwapQuote {
  tokenIn: TokenInfo;
  tokenOut: TokenInfo;
  amountIn: bigint;
  amountOut: bigint;
  priceImpact: number; // in basis points
  gasEstimate: bigint;
  route: Address[]; // token addresses in swap path
  provider: string; // DEX name
}

export interface LiquidityPosition {
  poolAddress: Address;
  token0: TokenInfo;
  token1: TokenInfo;
  liquidity: bigint;
  token0Amount: bigint;
  token1Amount: bigint;
  uncollectedFees0: bigint;
  uncollectedFees1: bigint;
  tickLower: number;
  tickUpper: number;
}

// Network Types
export interface NetworkConfig {
  chainId: number;
  name: string;
  shortName: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  rpcUrls: string[];
  blockExplorerUrls: string[];
  iconUrl?: string;
  isTestnet: boolean;
}

export interface GasPrice {
  slow: bigint;
  standard: bigint;
  fast: bigint;
  instant: bigint;
  estimatedTimes: {
    slow: number; // in seconds
    standard: number;
    fast: number;
    instant: number;
  };
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp?: string;
}

export interface PaginatedResponse<T = any> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// Error Types
export interface Web3Error {
  code: number;
  message: string;
  data?: any;
  stack?: string;
}

export interface TransactionError extends Web3Error {
  transactionHash?: Hash;
  receipt?: any;
}

// Event Types
export interface Web3Event {
  type: string;
  data: any;
  timestamp: number;
}

export interface TransactionEvent extends Web3Event {
  type: 'transaction_sent' | 'transaction_confirmed' | 'transaction_failed';
  data: {
    hash: Hash;
    from: Address;
    to?: Address;
    value?: bigint;
    gasUsed?: bigint;
  };
}

export interface AuthEvent extends Web3Event {
  type: 'auth_connected' | 'auth_disconnected' | 'auth_changed';
  data: {
    user?: Web3AuthUser;
    previousUser?: Web3AuthUser;
  };
}

// Utility Types
export type ChainId = number;
export type WalletAddress = Address;
export type SmartAccountAddress = Address;
export type TokenAddress = Address;
export type ContractAddress = Address;

// Type Guards
export function isAddress(value: string): value is Address {
  return /^0x[a-fA-F0-9]{40}$/.test(value);
}

export function isHash(value: string): value is Hash {
  return /^0x[a-fA-F0-9]{64}$/.test(value);
}

export function isHex(value: string): value is Hex {
  return /^0x[a-fA-F0-9]*$/.test(value);
}
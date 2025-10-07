import { useSmartAccountClient } from "@account-kit/react";
import { useQuery } from "@tanstack/react-query";
import { type Address } from "viem";

interface TransactionLog {
  contractAddress: string;
  logIndex: string;
  data: string;
  removed: boolean;
  topics: string[];
}

interface InternalTransaction {
  type: string;
  fromAddress: string;
  toAddress: string;
  value: string;
  gas: string;
  gasUsed: string;
  input: string;
  output: string;
  error?: string;
  revertReason?: string;
}

interface TokenTransfer {
  contractAddress: string;
  from: string;
  to: string;
  value: string;
  tokenName?: string;
  tokenSymbol?: string;
  tokenDecimal?: number;
  tokenType: 'ERC20' | 'ERC721' | 'ERC1155';
  tokenId?: string;
}

interface Transaction {
  network: string;
  hash: string;
  timeStamp: string;
  blockNumber: number;
  blockHash: string;
  nonce: number;
  transactionIndex: number;
  fromAddress: string;
  toAddress: string;
  contractAddress?: string;
  value: string;
  cumulativeGasUsed: string;
  effectiveGasPrice: string;
  gasUsed: string;
  logs: TransactionLog[];
  internalTxns: InternalTransaction[];
  tokenTransfers?: TokenTransfer[];
  transactionType: 'send' | 'receive' | 'contract' | 'swap' | 'mint' | 'unknown';
  status: 'success' | 'failed' | 'pending';
  gasPrice: string;
  maxFeePerGas?: string;
  maxPriorityFeePerGas?: string;
}

interface UseTransactionHistoryParams {
  address?: Address;
  limit?: number;
}

export const useTransactionHistory = ({ address, limit = 50 }: UseTransactionHistoryParams) => {
  const { client } = useSmartAccountClient({});
  const walletAddress = address || client?.account?.address;

  const {
    data: transactions,
    isLoading,
    error,
    refetch,
  } = useQuery<Transaction[], Error, Transaction[], readonly unknown[]>({
    queryKey: ["transactionHistory", walletAddress, client?.chain?.id, limit],
    queryFn: async () => {
      if (!walletAddress) {
        throw new Error("Wallet address not available");
      }

      const API_KEY = process.env.NEXT_PUBLIC_ALCHEMY_API_KEY;
      if (!API_KEY) {
        throw new Error("Alchemy API key not configured");
      }

      // Get network name for Alchemy API
      const networkMap: Record<number, string> = {
        1: "eth-mainnet",
        137: "polygon-mainnet",
        42161: "arb-mainnet",
        421614: "arb-sepolia",
        10: "opt-mainnet",
        8453: "base-mainnet",
      };

      const chainId = client?.chain?.id || 421614; // Default to Arbitrum Sepolia
      const network = networkMap[chainId] || "arb-sepolia";

      try {
        // First, try to get User Operations (ERC-4337 transactions)
        const userOpsResponse = await fetch(`https://${network}.g.alchemy.com/v2/${API_KEY}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "alchemy_getUserOperationsByAddress",
            params: [walletAddress, { limit }]
          }),
        });

        let userOps: any[] = [];
        if (userOpsResponse.ok) {
          const userOpsData = await userOpsResponse.json();
          userOps = userOpsData.result?.userOperations || [];
        }

        // Then get regular transactions as fallback
        const response = await fetch(`https://api.g.alchemy.com/data/v1/${API_KEY}/transactions/history/by-address`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            addresses: [
              {
                address: walletAddress,
                networks: [network],
              },
            ],
          }),
        });

        let regularTxs: any[] = [];
        if (response.ok) {
          const data = await response.json();
          regularTxs = data.transactions || [];
        }

        // Combine and process both types of transactions
        const allTransactions = [
          ...userOps.map((userOp: any) => convertUserOpToTransaction(userOp, walletAddress)),
          ...regularTxs
        ];

        // Process transactions to add enhanced data
        const processedTransactions = allTransactions.slice(0, limit).map((tx: any) => {
          const processedTx: Transaction = {
            ...tx,
            tokenTransfers: extractTokenTransfers(tx.logs || [], walletAddress),
            transactionType: determineTransactionType(tx, walletAddress),
            status: tx.status === '0x1' || tx.status === 'success' ? 'success' : 'failed',
            gasPrice: tx.gasPrice || tx.effectiveGasPrice || '0',
          };
          return processedTx;
        });
        
        return processedTransactions;
      } catch (err) {
        console.warn("Failed to fetch transaction history:", err);
        // Return empty array instead of throwing to prevent UI crashes
        return [];
      }
    },
    enabled: !!walletAddress && !!client,
    refetchInterval: 30000, // Refetch every 30 seconds
    retry: 3, // Retry failed requests
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });

  // Helper function to convert User Operation to Transaction format
  const convertUserOpToTransaction = (userOp: any, userAddress: string): any => {
    return {
      network: client?.chain?.name || "arbitrum-sepolia",
      hash: userOp.transactionHash || userOp.userOpHash,
      timeStamp: userOp.blockTime || Math.floor(Date.now() / 1000).toString(),
      blockNumber: userOp.blockNumber || 0,
      blockHash: userOp.blockHash || "",
      nonce: userOp.nonce || 0,
      transactionIndex: userOp.transactionIndex || 0,
      fromAddress: userOp.sender || userAddress,
      toAddress: userOp.target || userOp.callData?.to || "",
      contractAddress: userOp.factory || "",
      value: userOp.callValue || "0",
      cumulativeGasUsed: userOp.actualGasUsed || "0",
      effectiveGasPrice: userOp.actualGasCost || "0",
      gasUsed: userOp.actualGasUsed || "0",
      logs: userOp.logs || [],
      internalTxns: [],
      gasPrice: userOp.maxFeePerGas || "0",
      maxFeePerGas: userOp.maxFeePerGas,
      maxPriorityFeePerGas: userOp.maxPriorityFeePerGas,
      status: userOp.success !== false ? 'success' : 'failed',
    };
  };

  // Enhanced helper functions for transaction analysis
  const extractTokenTransfers = (logs: TransactionLog[], userAddress: string): TokenTransfer[] => {
    const transfers: TokenTransfer[] = [];
    
    // ERC20 Transfer event signature: Transfer(address,address,uint256)
    const ERC20_TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
    
    logs.forEach(log => {
      if (log.topics[0] === ERC20_TRANSFER_TOPIC && log.topics.length >= 3) {
        const from = '0x' + log.topics[1].slice(26);
        const to = '0x' + log.topics[2].slice(26);
        const value = log.data;
        
        transfers.push({
          contractAddress: log.contractAddress,
          from,
          to,
          value,
          tokenType: 'ERC20',
        });
      }
    });
    
    return transfers;
  };

  const determineTransactionType = (tx: any, userAddress: string): 'send' | 'receive' | 'contract' | 'swap' | 'mint' | 'unknown' => {
    const userAddr = userAddress.toLowerCase();
    const fromAddr = tx.fromAddress?.toLowerCase();
    const toAddr = tx.toAddress?.toLowerCase();
    
    // Check for contract creation
    if (tx.contractAddress) return 'contract';
    
    // Check for token transfers in logs
    const hasTokenTransfers = tx.logs?.some((log: any) => 
      log.topics[0] === '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
    );
    
    if (hasTokenTransfers) {
      // Could be swap, mint, or transfer
      const transferCount = tx.logs?.filter((log: any) => 
        log.topics[0] === '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
      ).length || 0;
      
      if (transferCount > 2) return 'swap';
      if (fromAddr === '0x0000000000000000000000000000000000000000') return 'mint';
    }
    
    // Basic send/receive logic
    if (fromAddr === userAddr) return 'send';
    if (toAddr === userAddr) return 'receive';
    
    return 'unknown';
  };

  const getTransactionType = (tx: Transaction): string => {
    switch (tx.transactionType) {
      case 'send': return 'Sent';
      case 'receive': return 'Received';
      case 'contract': return 'Contract';
      case 'swap': return 'Swap';
      case 'mint': return 'Mint';
      default: return 'Unknown';
    }
  };

  const getTransactionValue = (tx: Transaction): number => {
    return parseFloat(tx.value) / Math.pow(10, 18); // Convert from wei to ETH
  };

  const getFormattedDate = (timestamp: string): string => {
    return new Date(parseInt(timestamp) * 1000).toLocaleDateString();
  };

  const getFormattedTime = (timestamp: string): string => {
    return new Date(parseInt(timestamp) * 1000).toLocaleTimeString();
  };

  // Statistics
  const totalTransactions = transactions?.length || 0;
  const sentTransactions = transactions?.filter(tx => 
    tx.fromAddress.toLowerCase() === walletAddress?.toLowerCase()
  ).length || 0;
  const receivedTransactions = transactions?.filter(tx => 
    tx.toAddress.toLowerCase() === walletAddress?.toLowerCase()
  ).length || 0;

  return {
    transactions: transactions || [],
    totalTransactions,
    sentTransactions,
    receivedTransactions,
    isLoading,
    error,
    refetch,
    helpers: {
      getTransactionType,
      getTransactionValue,
      getFormattedDate,
      getFormattedTime,
    },
  };
};
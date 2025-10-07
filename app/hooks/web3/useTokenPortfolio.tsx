import { useSmartAccountClient } from "@account-kit/react";
import { useQuery } from "@tanstack/react-query";
import { type Address } from "viem";

interface TokenBalance {
  contractAddress: string | null;
  name: string;
  symbol: string;
  decimals: number;
  balance: string;
  balanceFormatted: string;
  price?: {
    value: number;
    currency: string;
  };
  metadata?: {
    logo?: string;
  };
  network: string;
}

interface UseTokenPortfolioParams {
  address?: Address;
}

export const useTokenPortfolio = ({ address }: UseTokenPortfolioParams) => {
  const { client } = useSmartAccountClient({});
  const walletAddress = address || client?.account?.address;

  const {
    data: tokens,
    isLoading,
    error,
    refetch,
  } = useQuery<TokenBalance[], Error, TokenBalance[], readonly unknown[]>({
    queryKey: ["tokenPortfolio", walletAddress, client?.chain?.id],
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

      const response = await fetch(`https://api.g.alchemy.com/data/v1/${API_KEY}/assets/tokens/by-address`, {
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
          withMetadata: true,
          withPrices: true,
          includeNativeTokens: true,
          includeErc20Tokens: true,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to fetch tokens: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      
      // Transform the response to our TokenBalance interface
      const tokens: TokenBalance[] = [];
      
      if (data.data && data.data[walletAddress]) {
        const addressData = data.data[walletAddress];
        
        Object.entries(addressData).forEach(([networkKey, networkData]: [string, any]) => {
          if (networkData.tokens) {
            networkData.tokens.forEach((token: any) => {
              tokens.push({
                contractAddress: token.contractAddress,
                name: token.name || "Unknown Token",
                symbol: token.symbol || "???",
                decimals: token.decimals || 18,
                balance: token.balance || "0",
                balanceFormatted: token.balanceFormatted || "0",
                price: token.price ? {
                  value: token.price.value,
                  currency: token.price.currency,
                } : undefined,
                metadata: token.metadata,
                network: networkKey,
              });
            });
          }
        });
      }

      return tokens;
    },
    enabled: !!walletAddress && !!client,
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  const totalValue = tokens?.reduce((sum, token) => {
    if (token.price && token.balanceFormatted) {
      return sum + (parseFloat(token.balanceFormatted) * token.price.value);
    }
    return sum;
  }, 0) || 0;

  return {
    tokens: tokens || [],
    totalValue,
    isLoading,
    error,
    refetch,
  };
};
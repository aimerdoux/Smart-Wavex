import { useSmartAccountClient } from "@account-kit/react";
import { useQuery } from "@tanstack/react-query";
import { type Address } from "viem";

interface NFTMetadata {
  name?: string;
  description?: string;
  image?: string;
  attributes?: Array<{
    trait_type: string;
    value: string;
  }>;
}

interface NFTContract {
  address: string;
  name?: string;
  symbol?: string;
  tokenType: "ERC721" | "ERC1155";
  totalSupply?: string;
  openseaMetadata?: {
    floorPrice?: number;
    collectionName?: string;
    imageUrl?: string;
    description?: string;
    externalUrl?: string;
  };
}

interface NFTItem {
  network: string;
  address: string;
  contract: NFTContract;
  tokenId: string;
  tokenType: string;
  name?: string;
  description?: string;
  image?: {
    cachedUrl?: string;
    thumbnailUrl?: string;
    pngUrl?: string;
    originalUrl?: string;
  };
  raw?: {
    tokenUri?: string;
    metadata?: NFTMetadata;
  };
  collection?: {
    name?: string;
    slug?: string;
    externalUrl?: string;
  };
  timeLastUpdated?: string;
}

interface UseNFTPortfolioParams {
  address?: Address;
}

export const useNFTPortfolio = ({ address }: UseNFTPortfolioParams) => {
  const { client } = useSmartAccountClient({});
  const walletAddress = address || client?.account?.address;

  const {
    data: nfts,
    isLoading,
    error,
    refetch,
  } = useQuery<NFTItem[], Error, NFTItem[], readonly unknown[]>({
    queryKey: ["nftPortfolio", walletAddress, client?.chain?.id],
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

      const response = await fetch(`https://api.g.alchemy.com/data/v1/${API_KEY}/assets/nfts/by-address`, {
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
          pageSize: 100,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch NFTs: ${response.statusText}`);
      }

      const data = await response.json();
      
      return data.data?.ownedNfts || [];
    },
    enabled: !!walletAddress && !!client,
    refetchInterval: 60000, // Refetch every minute
  });

  // Group NFTs by collection
  const nftsByCollection = nfts?.reduce((acc, nft) => {
    const collectionName = nft.contract.name || nft.collection?.name || "Unknown Collection";
    if (!acc[collectionName]) {
      acc[collectionName] = [];
    }
    acc[collectionName].push(nft);
    return acc;
  }, {} as Record<string, NFTItem[]>) || {};

  const totalNFTs = nfts?.length || 0;
  const totalCollections = Object.keys(nftsByCollection).length;

  return {
    nfts: nfts || [],
    nftsByCollection,
    totalNFTs,
    totalCollections,
    isLoading,
    error,
    refetch,
  };
};
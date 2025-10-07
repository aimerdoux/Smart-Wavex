"use client";

import React from "react";
import { useSmartAccountClient } from "@account-kit/react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Network, Wifi } from "lucide-react";

interface NetworkDetails {
  name: string;
  displayName: string;
  color: string;
  explorer: string;
  rpcUrl: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
}

const NETWORK_CONFIG: Record<number, NetworkDetails> = {
  1: {
    name: "ethereum",
    displayName: "Ethereum Mainnet",
    color: "bg-blue-500",
    explorer: "https://etherscan.io",
    rpcUrl: "https://eth-mainnet.g.alchemy.com/v2/",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 }
  },
  137: {
    name: "polygon",
    displayName: "Polygon Mainnet",
    color: "bg-purple-500",
    explorer: "https://polygonscan.com",
    rpcUrl: "https://polygon-mainnet.g.alchemy.com/v2/",
    nativeCurrency: { name: "MATIC", symbol: "MATIC", decimals: 18 }
  },
  42161: {
    name: "arbitrum",
    displayName: "Arbitrum One",
    color: "bg-blue-600",
    explorer: "https://arbiscan.io",
    rpcUrl: "https://arb-mainnet.g.alchemy.com/v2/",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 }
  },
  421614: {
    name: "arbitrum-sepolia",
    displayName: "Arbitrum Sepolia",
    color: "bg-orange-500",
    explorer: "https://sepolia.arbiscan.io",
    rpcUrl: "https://arb-sepolia.g.alchemy.com/v2/",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 }
  },
  10: {
    name: "optimism",
    displayName: "Optimism",
    color: "bg-red-500",
    explorer: "https://optimistic.etherscan.io",
    rpcUrl: "https://opt-mainnet.g.alchemy.com/v2/",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 }
  },
  8453: {
    name: "base",
    displayName: "Base",
    color: "bg-blue-400",
    explorer: "https://basescan.org",
    rpcUrl: "https://base-mainnet.g.alchemy.com/v2/",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 }
  }
};

interface NetworkInfoProps {
  variant?: "header" | "detailed" | "compact";
  showIcon?: boolean;
}

export const NetworkInfo: React.FC<NetworkInfoProps> = ({ 
  variant = "header", 
  showIcon = true 
}) => {
  const { client } = useSmartAccountClient({});
  
  const chainId = client?.chain?.id || 421614; // Default to Arbitrum Sepolia
  const networkDetails = NETWORK_CONFIG[chainId];
  const isTestnet = chainId === 421614; // Only Arbitrum Sepolia is testnet in our config

  if (!networkDetails) {
    return (
      <Badge variant="secondary" className="gap-1">
        {showIcon && <Network className="h-3 w-3" />}
        Unknown Network
      </Badge>
    );
  }

  if (variant === "compact") {
    return (
      <Badge variant={isTestnet ? "secondary" : "default"} className="gap-1">
        {showIcon && <Wifi className="h-3 w-3" />}
        {networkDetails.nativeCurrency.symbol}
      </Badge>
    );
  }

  if (variant === "detailed") {
    return (
      <div className="space-y-2 p-4 border rounded-lg bg-card">
        <div className="flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full ${networkDetails.color}`} />
          <h3 className="font-semibold">{networkDetails.displayName}</h3>
          {isTestnet && (
            <Badge variant="outline" className="text-xs">
              Testnet
            </Badge>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2 text-sm text-muted-foreground">
          <div>
            <span className="font-medium">Chain ID:</span> {chainId}
          </div>
          <div>
            <span className="font-medium">Currency:</span> {networkDetails.nativeCurrency.symbol}
          </div>
          <div className="col-span-2">
            <span className="font-medium">Explorer:</span>{" "}
            <a 
              href={networkDetails.explorer} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline"
            >
              {networkDetails.explorer}
            </a>
          </div>
        </div>
      </div>
    );
  }

  // Header variant (default)
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge 
            variant={isTestnet ? "secondary" : "default"} 
            className="gap-1 cursor-help"
          >
            <div className={`w-2 h-2 rounded-full ${networkDetails.color}`} />
            {networkDetails.displayName}
            {isTestnet && (
              <span className="text-xs opacity-75">(Testnet)</span>
            )}
          </Badge>
        </TooltipTrigger>
        <TooltipContent>
          <div className="space-y-1">
            <p><strong>Network:</strong> {networkDetails.displayName}</p>
            <p><strong>Chain ID:</strong> {chainId}</p>
            <p><strong>Currency:</strong> {networkDetails.nativeCurrency.symbol}</p>
            <p><strong>Type:</strong> {isTestnet ? "Testnet" : "Mainnet"}</p>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};
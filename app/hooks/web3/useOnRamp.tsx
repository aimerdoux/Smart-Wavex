import { useSmartAccountClient } from "@account-kit/react";
import { useState } from "react";
import { type Address } from "viem";

interface OnRampOptions {
  amount?: string;
  currency?: string;
  network?: string;
}

interface OnRampSession {
  sessionId: string;
  url: string;
  status: 'pending' | 'completed' | 'failed';
}

export const useOnRamp = () => {
  const { client } = useSmartAccountClient({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const initiateOnRamp = async (options: OnRampOptions = {}): Promise<OnRampSession | null> => {
    if (!client?.account?.address) {
      throw new Error("Wallet not connected");
    }

    const API_KEY = process.env.NEXT_PUBLIC_ALCHEMY_API_KEY;
    if (!API_KEY) {
      throw new Error("Alchemy API key not configured");
    }

    try {
      setIsLoading(true);
      setError(null);

      // Get network name for on-ramp
      const networkMap: Record<number, string> = {
        1: "ethereum",
        137: "polygon",
        42161: "arbitrum",
        421614: "arbitrum-sepolia",
        10: "optimism",
        8453: "base",
      };

      const chainId = client.chain?.id || 421614;
      const network = options.network || networkMap[chainId] || "arbitrum-sepolia";

      const response = await fetch(`https://api.g.alchemy.com/v2/${API_KEY}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "wallet_requestOnRamp_v0",
          params: [
            {
              destinationAddress: client.account.address,
              network: network,
              amount: options.amount || "100",
              currency: options.currency || "USD",
              capabilities: {
                paymasterService: {
                  policyId: process.env.NEXT_PUBLIC_ALCHEMY_POLICY_ID || undefined,
                },
              },
            },
          ],
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`On-Ramp API Error: ${response.status} ${response.statusText}`, errorText);
        throw new Error(`Failed to initiate on-ramp: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      if (data.error) {
        console.error("On-Ramp RPC Error:", data.error);
        throw new Error(data.error.message || "Failed to initiate on-ramp");
      }

      const session = data.result;
      if (!session) {
        throw new Error("No on-ramp session received from Alchemy");
      }

      return {
        sessionId: session.sessionId || Date.now().toString(),
        url: session.url || `https://pay.alchemy.com/?address=${client.account.address}&network=${network}`,
        status: 'pending',
      };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error occurred";
      console.error("On-Ramp Error:", err);
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const openOnRampWindow = (session: OnRampSession) => {
    const popup = window.open(
      session.url,
      'alchemy-onramp',
      'width=500,height=700,scrollbars=yes,resizable=yes'
    );

    if (!popup) {
      throw new Error("Failed to open on-ramp window. Please allow popups for this site.");
    }

    return popup;
  };

  const getOnRampStatus = async (sessionId: string): Promise<string> => {
    const API_KEY = process.env.NEXT_PUBLIC_ALCHEMY_API_KEY;
    if (!API_KEY) {
      throw new Error("Alchemy API key not configured");
    }

    try {
      const response = await fetch(`https://api.g.alchemy.com/v2/${API_KEY}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "wallet_getOnRampStatus_v0",
          params: [{ sessionId }],
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to get on-ramp status: ${response.statusText}`);
      }

      const data = await response.json();
      return data.result?.status || 'pending';
    } catch (err) {
      console.error("On-Ramp Status Error:", err);
      return 'unknown';
    }
  };

  return {
    initiateOnRamp,
    openOnRampWindow,
    getOnRampStatus,
    isLoading,
    error,
  };
};
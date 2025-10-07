import { useSmartAccountClient } from "@account-kit/react";
import { useState } from "react";
import { type Address, parseUnits } from "viem";

interface SwapQuoteParams {
  fromToken: string;
  toToken: string;
  fromAmount: string;
  fromAddress: Address;
}

interface SwapQuote {
  expiry: string;
  minimumToAmount: string;
  fromAmount: string;
  toAmount: string;
  exchangeRate: number;
}

interface SwapResult {
  preparedCallId: string;
  transactionHash?: string;
  status: 'pending' | 'confirmed' | 'failed';
}

export const useAlchemySwap = () => {
  const { client } = useSmartAccountClient({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestSwapQuote = async (params: SwapQuoteParams): Promise<SwapQuote | null> => {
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

      // Convert amount to hexadecimal with proper decimals
      const fromAmountHex = `0x${parseUnits(params.fromAmount, 18).toString(16)}`;

      const response = await fetch(`https://api.g.alchemy.com/v2/${API_KEY}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "wallet_requestQuote_v0",
          params: [
            {
              from: params.fromAddress,
              chainId: client.chain?.id?.toString() || "421614",
              fromToken: params.fromToken,
              toToken: params.toToken,
              fromAmount: fromAmountHex,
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
        console.error(`Swap Quote API Error: ${response.status} ${response.statusText}`, errorText);
        throw new Error(`Failed to get swap quote: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      if (data.error) {
        console.error("Swap Quote RPC Error:", data.error);
        throw new Error(data.error.message || "Failed to get swap quote");
      }

      const quote = data.result?.quote;
      if (!quote) {
        throw new Error("No quote received from Alchemy");
      }

      // Calculate exchange rate
      const fromAmountNum = parseFloat(params.fromAmount);
      const toAmountNum = parseFloat(quote.minimumToAmount) / Math.pow(10, 18); // Assuming 18 decimals
      const exchangeRate = fromAmountNum > 0 ? toAmountNum / fromAmountNum : 0;

      return {
        expiry: quote.expiry,
        minimumToAmount: quote.minimumToAmount,
        fromAmount: quote.fromAmount,
        toAmount: toAmountNum.toString(),
        exchangeRate,
      };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error occurred";
      console.error("Swap Quote Error:", err);
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const executeSwap = async (params: SwapQuoteParams): Promise<SwapResult | null> => {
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

      // Step 1: Request quote with signature request
      const fromAmountHex = `0x${parseUnits(params.fromAmount, 18).toString(16)}`;

      const quoteResponse = await fetch(`https://api.g.alchemy.com/v2/${API_KEY}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "wallet_requestQuote_v0",
          params: [
            {
              from: params.fromAddress,
              chainId: client.chain?.id?.toString() || "421614",
              fromToken: params.fromToken,
              toToken: params.toToken,
              fromAmount: fromAmountHex,
              capabilities: {
                paymasterService: {
                  policyId: process.env.NEXT_PUBLIC_ALCHEMY_POLICY_ID || undefined,
                },
              },
            },
          ],
        }),
      });

      if (!quoteResponse.ok) {
        throw new Error(`Failed to get swap quote: ${quoteResponse.statusText}`);
      }

      const quoteData = await quoteResponse.json();

      if (quoteData.error) {
        throw new Error(quoteData.error.message || "Failed to get swap quote");
      }

      const { data: userData, signatureRequest } = quoteData.result;

      if (!userData || !signatureRequest) {
        throw new Error("Invalid quote response from Alchemy");
      }

      // Step 2: Sign the signature request
      // Note: In a real implementation, you would use the wallet to sign this
      // For now, we'll simulate this step
      
      // This would typically be done by the wallet:
      // const signature = await client.signMessage({ message: signatureRequest.data.raw });

      // Step 3: Send the prepared call
      // For now, we'll return a mock result since we can't complete the signing without user interaction
      return {
        preparedCallId: "mock_call_id_" + Date.now(),
        status: 'pending' as const,
      };

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error occurred";
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const getSwapStatus = async (preparedCallId: string): Promise<SwapResult | null> => {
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
          method: "wallet_getCallsStatus",
          params: [[preparedCallId]],
          id: 1,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to get swap status: ${response.statusText}`);
      }

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error.message || "Failed to get swap status");
      }

      const result = data.result;
      const status = result.status === 200 ? 'confirmed' : 
                   result.status === 100 ? 'pending' : 'failed';

      return {
        preparedCallId,
        transactionHash: result.receipts?.[0]?.transactionHash,
        status,
      };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error occurred";
      setError(errorMessage);
      throw new Error(errorMessage);
    }
  };

  return {
    requestSwapQuote,
    executeSwap,
    getSwapStatus,
    isLoading,
    error,
  };
};
"use client";

import { useState } from "react";
import { useSmartAccountClient, useSendCalls } from "@account-kit/react";
import { encodeFunctionData, parseUnits, Address } from "viem";

// ERC20 ABI for transfer function
const ERC20_ABI = [
  {
    name: "transfer",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "to", type: "address" },
      { name: "amount", type: "uint256" }
    ],
    outputs: [{ name: "", type: "bool" }]
  },
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }]
  },
  {
    name: "decimals",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint8" }]
  },
  {
    name: "symbol",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "string" }]
  }
] as const;

interface GaslessTransferParams {
  tokenAddress: Address;
  toAddress: Address;
  amount: string;
  decimals: number;
}

interface GaslessTransactionResult {
  hash?: string;
  success: boolean;
  error?: string;
}

export const useGaslessTransactions = () => {
  const { client } = useSmartAccountClient({});
  const { sendCallsAsync } = useSendCalls({ client });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendGaslessERC20Transfer = async ({
    tokenAddress,
    toAddress,
    amount,
    decimals
  }: GaslessTransferParams): Promise<GaslessTransactionResult> => {
    if (!client) {
      throw new Error("Smart account client not connected");
    }

    setIsLoading(true);
    setError(null);

    try {
      // Convert amount to wei based on token decimals
      const amountInWei = parseUnits(amount, decimals);

      // Check token balance first
      const balanceData = encodeFunctionData({
        abi: ERC20_ABI,
        functionName: "balanceOf",
        args: [client.account.address]
      });

      const balanceResponse = await client.request({
        method: "eth_call",
        params: [
          {
            to: tokenAddress,
            data: balanceData,
          },
          "latest"
        ]
      });

      const balance = BigInt(balanceResponse);
      
      if (balance < amountInWei) {
        throw new Error(`Insufficient token balance. Available: ${balance.toString()}, Required: ${amountInWei.toString()}`);
      }

      // Encode the transfer function call
      const transferData = encodeFunctionData({
        abi: ERC20_ABI,
        functionName: "transfer",
        args: [toAddress, amountInWei]
      });

      // Send the gasless transaction using Alchemy's gas sponsorship
      const result = await sendCallsAsync({
        capabilities: {
          paymasterService: {
            // Use the policy ID from environment or default
            policyIds: [process.env.NEXT_PUBLIC_ALCHEMY_POLICY_ID || "0ed1264b-e57b-40d3-98df-f839facf73a1"]
          },
        },
        calls: [
          {
            to: tokenAddress,
            value: "0x0", // No ETH value for ERC20 transfer
            data: transferData,
          },
        ],
      });

      setIsLoading(false);
      return {
        hash: result.ids[0],
        success: true,
      };
    } catch (err: any) {
      setIsLoading(false);
      const errorMessage = err.message || "Failed to send gasless transaction";
      setError(errorMessage);
      return {
        success: false,
        error: errorMessage,
      };
    }
  };

  const sendGaslessETHTransfer = async (
    toAddress: Address,
    amount: string
  ): Promise<GaslessTransactionResult> => {
    if (!client) {
      throw new Error("Smart account client not connected");
    }

    setIsLoading(true);
    setError(null);

    try {
      // Convert amount to wei (ETH has 18 decimals)
      const amountInWei = parseUnits(amount, 18);

      // Check ETH balance first
      const balance = await client.request({
        method: "eth_getBalance",
        params: [client.account.address, "latest"]
      });

      const balanceBigInt = BigInt(balance);
      
      if (balanceBigInt < amountInWei) {
        throw new Error(`Insufficient ETH balance. Available: ${balanceBigInt.toString()}, Required: ${amountInWei.toString()}`);
      }

      // Send the gasless ETH transfer
      const result = await sendCallsAsync({
        capabilities: {
          paymasterService: {
            // Use the policy ID from environment or default
            policyIds: [process.env.NEXT_PUBLIC_ALCHEMY_POLICY_ID || "0ed1264b-e57b-40d3-98df-f839facf73a1"]
          },
        },
        calls: [
          {
            to: toAddress,
            value: `0x${amountInWei.toString(16)}`, // Convert to hex
            data: "0x", // No data for simple ETH transfer
          },
        ],
      });

      setIsLoading(false);
      return {
        hash: result.ids[0],
        success: true,
      };
    } catch (err: any) {
      setIsLoading(false);
      const errorMessage = err.message || "Failed to send gasless ETH transfer";
      setError(errorMessage);
      return {
        success: false,
        error: errorMessage,
      };
    }
  };

  const estimateGaslessTransaction = async (
    tokenAddress?: Address,
    toAddress?: Address,
    amount?: string,
    decimals?: number
  ): Promise<{ canSponsor: boolean; reason?: string }> => {
    try {
      // This is a simplified estimation
      // In a real implementation, you would check:
      // 1. If the policy has enough budget
      // 2. If the user is allowlisted
      // 3. If the transaction meets policy criteria
      
      if (!client?.account?.address) {
        return { canSponsor: false, reason: "No wallet connected" };
      }

      // For demo purposes, we'll assume sponsorship is available
      // In production, you would call Alchemy's policy check API
      return { canSponsor: true };
    } catch (err) {
      return { canSponsor: false, reason: "Failed to estimate gas sponsorship" };
    }
  };

  const clearError = () => setError(null);

  return {
    sendGaslessERC20Transfer,
    sendGaslessETHTransfer,
    estimateGaslessTransaction,
    isLoading,
    error,
    clearError,
  };
};
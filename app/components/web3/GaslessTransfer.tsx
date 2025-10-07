"use client";

import React, { useState, useEffect } from "react";
import { useGaslessTransactions } from "../../hooks/web3/useGaslessTransactions";
import { useSmartAccountClient } from "@account-kit/react";
import { Address, isAddress } from "viem";
import { NetworkInfo } from "./network-info";
import { formatAddress } from "@/lib/utils";

interface Token {
  address: Address;
  symbol: string;
  decimals: number;
  balance?: string;
}

// Common ERC20 tokens on Arbitrum Sepolia for testing
const COMMON_TOKENS: Token[] = [
  {
    address: "0x980B62Da83eFf3D4576C647993b0c1D7faf17c73" as Address, // Example USDC on Arbitrum Sepolia
    symbol: "USDC",
    decimals: 6,
  },
  {
    address: "0x5C84bc60a6b6b2c3b5Fd5b8B8C8B8C8B8C8B8C8B" as Address, // Example DAI (placeholder)
    symbol: "DAI", 
    decimals: 18,
  },
];

export const GaslessTransfer: React.FC = () => {
  const { client } = useSmartAccountClient({});
  const {
    sendGaslessERC20Transfer,
    sendGaslessETHTransfer,
    estimateGaslessTransaction,
    isLoading,
    error,
    clearError,
  } = useGaslessTransactions();

  const [selectedToken, setSelectedToken] = useState<Token | null>(null);
  const [toAddress, setToAddress] = useState("");
  const [amount, setAmount] = useState("");
  const [isETHTransfer, setIsETHTransfer] = useState(true);
  const [canSponsor, setCanSponsor] = useState(false);
  const [sponsorshipReason, setSponsorshipReason] = useState("");
  const [txHash, setTxHash] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);

  // Check if transaction can be sponsored when inputs change
  useEffect(() => {
    const checkSponsorship = async () => {
      if (toAddress && amount && isAddress(toAddress)) {
        const result = await estimateGaslessTransaction(
          selectedToken?.address,
          toAddress as Address,
          amount,
          selectedToken?.decimals || 18
        );
        setCanSponsor(result.canSponsor);
        setSponsorshipReason(result.reason || "");
      } else {
        setCanSponsor(false);
        setSponsorshipReason("");
      }
    };

    checkSponsorship();
  }, [selectedToken, toAddress, amount, isETHTransfer, estimateGaslessTransaction]);

  const validateInputs = (): string | null => {
    if (!toAddress) return "Please enter a recipient address";
    if (!isAddress(toAddress)) return "Please enter a valid address";
    if (!amount) return "Please enter an amount";
    if (parseFloat(amount) <= 0) return "Amount must be greater than 0";
    if (!isETHTransfer && !selectedToken) return "Please select a token";
    return null;
  };

  const handleSend = async () => {
    const validationError = validateInputs();
    if (validationError) {
      alert(validationError);
      return;
    }

    clearError();
    setShowSuccess(false);

    try {
      let result;
      
      if (isETHTransfer) {
        result = await sendGaslessETHTransfer(toAddress as Address, amount);
      } else if (selectedToken) {
        result = await sendGaslessERC20Transfer({
          tokenAddress: selectedToken.address,
          toAddress: toAddress as Address,
          amount,
          decimals: selectedToken.decimals,
        });
      }

      if (result?.success && result.hash) {
        setTxHash(result.hash);
        setShowSuccess(true);
        setToAddress("");
        setAmount("");
      } else if (result?.error) {
        // Show user-friendly error message
        const userFriendlyError = result.error.includes("Insufficient") 
          ? "Insufficient balance for this transaction"
          : result.error.includes("transfer amount exceeds balance")
          ? "Transfer amount exceeds your token balance"
          : result.error.includes("RPC Request failed")
          ? "Network error. Please try again."
          : "Transaction failed. Please try again.";
        alert(userFriendlyError);
      }
    } catch (err: any) {
      console.error("Failed to send gasless transaction:", err);
      const userFriendlyError = err.message?.includes("Insufficient") 
        ? "Insufficient balance for this transaction"
        : err.message?.includes("User rejected")
        ? "Transaction was cancelled"
        : "An unexpected error occurred. Please try again.";
      alert(userFriendlyError);
    }
  };

  const isValidForm = () => {
    return (
      isAddress(toAddress) &&
      amount &&
      parseFloat(amount) > 0 &&
      (isETHTransfer || selectedToken) &&
      canSponsor
    );
  };



  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-gray-900">Gasless Transfer</h2>
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
          <span className="text-sm text-green-600 font-medium">Gas Sponsored</span>
        </div>
      </div>
      <div className="mb-6">
        <NetworkInfo variant="compact" />
      </div>

      {/* Success Message */}
      {showSuccess && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center">
            <svg className="w-5 h-5 text-green-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <div>
              <p className="text-green-800 font-medium">Transaction sent successfully!</p>
              <p className="text-green-600 text-sm">Hash: {formatAddress(txHash)}</p>
            </div>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center">
            <svg className="w-5 h-5 text-red-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-red-800">{error}</p>
          </div>
        </div>
      )}

      {/* Asset Selection */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-3">Select Asset</label>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setIsETHTransfer(true)}
            className={`p-4 rounded-lg border-2 transition-colors ${
              isETHTransfer
                ? "border-blue-500 bg-blue-50"
                : "border-gray-200 hover:border-gray-300"
            }`}
          >
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gray-800 rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-bold">ETH</span>
              </div>
              <div className="text-left">
                <p className="font-medium text-gray-900">Ethereum</p>
                <p className="text-sm text-gray-500">ETH</p>
              </div>
            </div>
          </button>

          <div className="relative">
            <button
              onClick={() => setIsETHTransfer(false)}
              className={`w-full p-4 rounded-lg border-2 transition-colors ${
                !isETHTransfer
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-200 hover:border-gray-300"
              }`}
            >
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                  <span className="text-white text-sm font-bold">ERC</span>
                </div>
                <div className="text-left">
                  <p className="font-medium text-gray-900">ERC20 Tokens</p>
                  <p className="text-sm text-gray-500">
                    {selectedToken ? selectedToken.symbol : "Select token"}
                  </p>
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Token Selection (only show if ERC20 is selected) */}
      {!isETHTransfer && (
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-3">Choose Token</label>
          <div className="space-y-2">
            {COMMON_TOKENS.map((token) => (
              <button
                key={token.address}
                onClick={() => setSelectedToken(token)}
                className={`w-full p-3 rounded-lg border transition-colors text-left ${
                  selectedToken?.address === token.address
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">{token.symbol}</p>
                    <p className="text-sm text-gray-500">{formatAddress(token.address)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-600">Decimals: {token.decimals}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Recipient Address */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Recipient Address
        </label>
        <input
          type="text"
          value={toAddress}
          onChange={(e) => setToAddress(e.target.value)}
          placeholder="0x..."
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        {toAddress && !isAddress(toAddress) && (
          <p className="text-red-500 text-sm mt-1">Invalid address format</p>
        )}
      </div>

      {/* Amount */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Amount
        </label>
        <div className="relative">
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.0"
            step="any"
            min="0"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-16"
          />
          <div className="absolute inset-y-0 right-0 flex items-center pr-3">
            <span className="text-gray-500 text-sm">
              {isETHTransfer ? "ETH" : selectedToken?.symbol || ""}
            </span>
          </div>
        </div>
      </div>

      {/* Gas Sponsorship Status */}
      <div className="mb-6 p-4 bg-gray-50 rounded-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            <span className="text-sm font-medium text-gray-700">Gas Fees</span>
          </div>
          <div className="flex items-center space-x-2">
            {canSponsor ? (
              <>
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-sm text-green-600 font-medium">Sponsored</span>
              </>
            ) : (
              <>
                <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                <span className="text-sm text-red-600 font-medium">Not Available</span>
              </>
            )}
          </div>
        </div>
        {sponsorshipReason && (
          <p className="text-sm text-gray-600 mt-2">{sponsorshipReason}</p>
        )}
      </div>

      {/* Send Button */}
      <button
        onClick={handleSend}
        disabled={!isValidForm() || isLoading}
        className={`w-full py-3 px-4 rounded-lg font-medium transition-colors ${
          isValidForm() && !isLoading
            ? "bg-blue-600 text-white hover:bg-blue-700"
            : "bg-gray-300 text-gray-500 cursor-not-allowed"
        }`}
      >
        {isLoading ? (
          <div className="flex items-center justify-center space-x-2">
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            <span>Sending...</span>
          </div>
        ) : (
          `Send ${isETHTransfer ? "ETH" : selectedToken?.symbol || "Token"} (Gas Free)`
        )}
      </button>

      {/* Info */}
      <div className="mt-4 p-3 bg-blue-50 rounded-lg">
        <div className="flex items-start space-x-2">
          <svg className="w-5 h-5 text-blue-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div>
            <p className="text-sm text-blue-800 font-medium">Gasless Transactions</p>
            <p className="text-sm text-blue-700 mt-1">
              This transaction is sponsored by Alchemy's Gas Manager. You don't need to pay any gas fees!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
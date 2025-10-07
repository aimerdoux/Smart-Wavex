"use client";

import React, { useState } from "react";
import { useOnRamp } from "../../hooks/web3/useOnRamp";
import { useSmartAccountClient } from "@account-kit/react";

export const OnRamp: React.FC = () => {
  const [amount, setAmount] = useState("100");
  const [currency, setCurrency] = useState("USD");
  const [isProcessing, setIsProcessing] = useState(false);
  const { client } = useSmartAccountClient({});
  const { initiateOnRamp, openOnRampWindow, isLoading, error } = useOnRamp();

  const handleBuyCrypto = async () => {
    if (!client?.account?.address) {
      alert("Please connect your wallet first");
      return;
    }

    try {
      setIsProcessing(true);
      const session = await initiateOnRamp({
        amount,
        currency,
      });

      if (session) {
        openOnRampWindow(session);
      }
    } catch (err) {
      console.error("On-ramp error:", err);
      alert(err instanceof Error ? err.message : "Failed to initiate purchase");
    } finally {
      setIsProcessing(false);
    }
  };

  const currencies = [
    { code: "USD", symbol: "$", name: "US Dollar" },
    { code: "EUR", symbol: "€", name: "Euro" },
    { code: "GBP", symbol: "£", name: "British Pound" },
    { code: "CAD", symbol: "C$", name: "Canadian Dollar" },
  ];

  const amounts = ["50", "100", "250", "500", "1000"];

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      {/* Coming Soon Banner */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <span className="text-2xl">🚧</span>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-yellow-800">Coming Soon</h3>
            <p className="text-sm text-yellow-700">
              On-ramp functionality is currently under development and will be available soon.
            </p>
          </div>
        </div>
      </div>
      
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900">Buy Crypto</h2>
        <div className="text-sm text-gray-500">
          💳 Powered by Alchemy Pay
        </div>
      </div>

      {!client?.account?.address ? (
        <div className="text-center py-8">
          <div className="text-gray-500 mb-4">
            <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <p className="text-gray-600 mb-4">Connect your wallet to buy crypto</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Currency Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Currency
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {currencies.map((curr) => (
                <option key={curr.code} value={curr.code}>
                  {curr.symbol} {curr.name} ({curr.code})
                </option>
              ))}
            </select>
          </div>

          {/* Amount Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Amount
            </label>
            <div className="grid grid-cols-5 gap-2 mb-3">
              {amounts.map((amt) => (
                <button
                  key={amt}
                  onClick={() => setAmount(amt)}
                  className={`p-2 text-sm rounded-lg border transition-colors ${
                    amount === amt
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-gray-700 border-gray-300 hover:border-blue-300"
                  }`}
                >
                  {currencies.find(c => c.code === currency)?.symbol}{amt}
                </button>
              ))}
            </div>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Custom amount"
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              min="1"
              max="10000"
            />
          </div>

          {/* Destination Address */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Destination Address
            </label>
            <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
              <p className="text-sm text-gray-600 font-mono break-all">
                {client.account.address}
              </p>
            </div>
          </div>

          {/* Network Info */}
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <svg className="w-5 h-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-blue-800">
                  Network: {client.chain?.name || "Arbitrum Sepolia"}
                </h3>
                <p className="text-sm text-blue-700 mt-1">
                  Crypto will be deposited to your smart wallet on this network.
                </p>
              </div>
            </div>
          </div>

          {/* Error Display */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">Error: {error}</p>
            </div>
          )}

          {/* Buy Button */}
          <button
            onClick={handleBuyCrypto}
            disabled={isLoading || isProcessing || !amount || parseFloat(amount) <= 0}
            className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            {isLoading || isProcessing ? "Processing..." : `Buy ${currencies.find(c => c.code === currency)?.symbol}${amount} of Crypto`}
          </button>

          {/* Disclaimer */}
          <div className="text-xs text-gray-500 text-center space-y-1">
            <p>🔒 Secure payment processing via Alchemy Pay</p>
            <p>⚡ Funds will appear in your wallet within minutes</p>
            <p>📱 Supports credit/debit cards and bank transfers</p>
          </div>
        </div>
      )}
    </div>
  );
};
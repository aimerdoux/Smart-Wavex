"use client";

import React, { useState } from "react";
import { useTokenPortfolio } from "../../hooks/web3/useTokenPortfolio";
import { useSendUserOperation, useSmartAccountClient } from "@account-kit/react";
import { encodeFunctionData, parseEther, type Address } from "viem";

interface TransferModalProps {
  token: any;
  isOpen: boolean;
  onClose: () => void;
}

const TransferModal: React.FC<TransferModalProps> = ({ token, isOpen, onClose }) => {
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { client } = useSmartAccountClient({});
  const { sendUserOperation } = useSendUserOperation({ client });

  const handleTransfer = async () => {
    if (!recipient || !amount || !token) return;

    setIsLoading(true);
    try {
      if (token.contractAddress === "0x0000000000000000000000000000000000000000") {
        // Native ETH transfer
        await sendUserOperation({
          uo: {
            target: recipient as Address,
            data: "0x",
            value: parseEther(amount),
          },
        });
      } else {
        // ERC20 token transfer
        const transferData = encodeFunctionData({
          abi: [
            {
              name: "transfer",
              type: "function",
              inputs: [
                { name: "to", type: "address" },
                { name: "amount", type: "uint256" },
              ],
              outputs: [{ name: "", type: "bool" }],
            },
          ],
          functionName: "transfer",
          args: [recipient as Address, parseEther(amount)],
        });

        await sendUserOperation({
          uo: {
            target: token.contractAddress as Address,
            data: transferData,
          },
        });
      }

      onClose();
      setRecipient("");
      setAmount("");
    } catch (error) {
      console.error("Transfer failed:", error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-96 max-w-md">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Transfer {token?.symbol}</h3>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            ✕
          </button>
        </div>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Recipient Address
            </label>
            <input
              type="text"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="0x..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Amount
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.0"
              step="0.000001"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-sm text-gray-500 mt-1">
              Balance: {parseFloat(token?.balance || "0").toFixed(6)} {token?.symbol}
            </p>
          </div>
          
          <div className="flex space-x-3 pt-4">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleTransfer}
              disabled={!recipient || !amount || isLoading}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? "Sending..." : "Transfer"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const TokenPortfolio: React.FC = () => {
  const { tokens, totalValue, isLoading, error, refetch } = useTokenPortfolio({});
  const [selectedToken, setSelectedToken] = useState<any>(null);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);

  const handleTransferClick = (token: any) => {
    setSelectedToken(token);
    setIsTransferModalOpen(true);
  };

  const closeTransferModal = () => {
    setIsTransferModalOpen(false);
    setSelectedToken(null);
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold mb-4">Token Portfolio</h2>
        <div className="animate-pulse space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex items-center space-x-4">
              <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
              <div className="flex-1">
                <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/3"></div>
              </div>
              <div className="h-4 bg-gray-200 rounded w-1/6"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold mb-4">Token Portfolio</h2>
        <div className="text-red-600 text-center py-4">
          <p>Failed to load portfolio data</p>
          <button
            onClick={() => refetch()}
            className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold">Token Portfolio</h2>
        <button
          onClick={() => refetch()}
          className="text-blue-600 hover:text-blue-800 text-sm"
        >
          Refresh
        </button>
      </div>

      <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg">
        <p className="text-sm text-gray-600">Total Portfolio Value</p>
        <p className="text-2xl font-bold text-gray-900">
          ${totalValue.toFixed(2)}
        </p>
      </div>

      <div className="space-y-3">
        {tokens.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p>No tokens found in your wallet</p>
          </div>
        ) : (
          tokens.map((token, index) => (
            <div
              key={`${token.contractAddress}-${index}`}
              className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
            >
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center">
                  <span className="text-white font-semibold text-sm">
                    {token.symbol?.slice(0, 2) || "??"}
                  </span>
                </div>
                <div>
                  <p className="font-medium text-gray-900">
                    {token.name || token.symbol || "Unknown Token"}
                  </p>
                  <p className="text-sm text-gray-500">
                    {parseFloat(token.balance).toFixed(6)} {token.symbol}
                  </p>
                </div>
              </div>
              
              <div className="text-right">
                <p className="font-medium text-gray-900">
                  ${token.price && token.balanceFormatted 
                    ? (parseFloat(token.balanceFormatted) * token.price.value).toFixed(2) 
                    : "0.00"}
                </p>
                <button
                  onClick={() => handleTransferClick(token)}
                  className="mt-1 px-3 py-1 text-xs bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Transfer
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <TransferModal
        token={selectedToken}
        isOpen={isTransferModalOpen}
        onClose={closeTransferModal}
      />
    </div>
  );
};
"use client";

import React, { useState, useMemo } from "react";
import { useTransactionHistory } from "../../hooks/web3/useTransactionHistory";
import { useSmartAccountClient } from "@account-kit/react";
import { formatAddress } from "@/lib/utils";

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
  logs: any[];
  internalTxns: any[];
  tokenTransfers?: any[];
  transactionType: 'send' | 'receive' | 'contract' | 'swap' | 'mint' | 'unknown';
  status: 'success' | 'failed' | 'pending';
  gasPrice: string;
  maxFeePerGas?: string;
  maxPriorityFeePerGas?: string;
}

const TransactionIcon: React.FC<{ type: string; status: string }> = ({ type, status }) => {
  const getIcon = () => {
    switch (type) {
      case 'send':
        return (
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
            status === 'success' ? 'bg-red-100' : 'bg-gray-100'
          }`}>
            <svg className={`w-5 h-5 ${status === 'success' ? 'text-red-600' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11l5-5m0 0l5 5m-5-5v12" />
            </svg>
          </div>
        );
      case 'receive':
        return (
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
            status === 'success' ? 'bg-green-100' : 'bg-gray-100'
          }`}>
            <svg className={`w-5 h-5 ${status === 'success' ? 'text-green-600' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 13l-5 5m0 0l-5-5m5 5V6" />
            </svg>
          </div>
        );
      case 'swap':
        return (
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
            status === 'success' ? 'bg-blue-100' : 'bg-gray-100'
          }`}>
            <svg className={`w-5 h-5 ${status === 'success' ? 'text-blue-600' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
          </div>
        );
      case 'mint':
        return (
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
            status === 'success' ? 'bg-purple-100' : 'bg-gray-100'
          }`}>
            <svg className={`w-5 h-5 ${status === 'success' ? 'text-purple-600' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
          </div>
        );
      case 'contract':
        return (
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
            status === 'success' ? 'bg-orange-100' : 'bg-gray-100'
          }`}>
            <svg className={`w-5 h-5 ${status === 'success' ? 'text-orange-600' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
        );
      default:
        return (
          <div className="w-10 h-10 rounded-full flex items-center justify-center bg-gray-100">
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        );
    }
  };

  return getIcon();
};

const TransactionDetailModal: React.FC<{
  transaction: Transaction;
  isOpen: boolean;
  onClose: () => void;
}> = ({ transaction, isOpen, onClose }) => {
  if (!isOpen || !transaction) return null;

  const openInExplorer = () => {
    const explorerUrl = `https://sepolia.arbiscan.io/tx/${transaction.hash}`;
    window.open(explorerUrl, "_blank");
  };

  const formatValue = (value: string) => {
    const ethValue = parseFloat(value) / Math.pow(10, 18);
    return ethValue.toFixed(6);
  };

  const formatGas = (gas: string) => {
    return parseInt(gas).toLocaleString();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="p-6">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center space-x-3">
              <TransactionIcon type={transaction.transactionType} status={transaction.status} />
              <div>
                <h3 className="text-lg font-semibold capitalize">{transaction.transactionType}</h3>
                <p className={`text-sm ${
                  transaction.status === 'success' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {transaction.status === 'success' ? 'Confirmed' : 'Failed'}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Transaction Details */}
          <div className="space-y-4">
            {/* Value */}
            <div className="flex justify-between items-center py-3 border-b border-gray-100">
              <span className="text-gray-600">Amount</span>
              <span className="font-semibold">{formatValue(transaction.value)} ETH</span>
            </div>

            {/* Gas */}
            <div className="flex justify-between items-center py-3 border-b border-gray-100">
              <span className="text-gray-600">Gas Used</span>
              <span className="font-semibold">{formatGas(transaction.gasUsed)}</span>
            </div>

            {/* Gas Price */}
            <div className="flex justify-between items-center py-3 border-b border-gray-100">
              <span className="text-gray-600">Gas Price</span>
              <span className="font-semibold">{(parseInt(transaction.gasPrice) / Math.pow(10, 9)).toFixed(2)} Gwei</span>
            </div>

            {/* From */}
            <div className="py-3 border-b border-gray-100">
              <div className="text-gray-600 mb-1">From</div>
              <div className="font-mono text-sm break-all">{transaction.fromAddress}</div>
            </div>

            {/* To */}
            <div className="py-3 border-b border-gray-100">
              <div className="text-gray-600 mb-1">To</div>
              <div className="font-mono text-sm break-all">{transaction.toAddress}</div>
            </div>

            {/* Hash */}
            <div className="py-3 border-b border-gray-100">
              <div className="text-gray-600 mb-1">Transaction Hash</div>
              <div className="font-mono text-sm break-all">{transaction.hash}</div>
            </div>

            {/* Token Transfers */}
            {transaction.tokenTransfers && transaction.tokenTransfers.length > 0 && (
              <div className="py-3 border-b border-gray-100">
                <div className="text-gray-600 mb-2">Token Transfers</div>
                <div className="space-y-2">
                  {transaction.tokenTransfers.map((transfer, index) => (
                    <div key={index} className="bg-gray-50 p-3 rounded-lg">
                      <div className="text-sm">
                        <div className="font-semibold">{transfer.tokenSymbol || 'Unknown Token'}</div>
                        <div className="text-gray-600">From: {transfer.from.slice(0, 10)}...</div>
                        <div className="text-gray-600">To: {transfer.to.slice(0, 10)}...</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Timestamp */}
            <div className="flex justify-between items-center py-3">
              <span className="text-gray-600">Date</span>
              <span className="font-semibold">
                {new Date(parseInt(transaction.timeStamp) * 1000).toLocaleString()}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-6 space-y-3">
            <button
              onClick={openInExplorer}
              className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              View on Explorer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const TransactionHistory: React.FC = () => {
  const { client } = useSmartAccountClient({});
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [filter, setFilter] = useState<'all' | 'send' | 'receive' | 'swap' | 'contract'>('all');

  const {
    transactions,
    isLoading,
    error,
    refetch,
    helpers,
    totalTransactions,
    sentTransactions,
    receivedTransactions,
  } = useTransactionHistory({ limit: 100 });

  const { getTransactionType, getTransactionValue, getFormattedDate, getFormattedTime } = helpers;

  const filteredTransactions = useMemo(() => {
    if (!transactions) return [];
    if (filter === 'all') return transactions;
    return transactions.filter(tx => tx.transactionType === filter);
  }, [transactions, filter]);

  const formatValue = (value: string) => {
    const ethValue = parseFloat(value) / Math.pow(10, 18);
    if (ethValue === 0) return '0';
    if (ethValue < 0.0001) return '< 0.0001';
    return ethValue.toFixed(4);
  };



  const getTransactionDescription = (tx: Transaction) => {
    const userAddress = client?.account?.address?.toLowerCase();
    
    if (tx.transactionType === 'send') {
      return `To ${formatAddress(tx.toAddress)}`;
    } else if (tx.transactionType === 'receive') {
      return `From ${formatAddress(tx.fromAddress)}`;
    } else if (tx.transactionType === 'swap') {
      return 'Token Swap';
    } else if (tx.transactionType === 'mint') {
      return 'Token Mint';
    } else if (tx.transactionType === 'contract') {
      return 'Contract Interaction';
    }
    return 'Unknown';
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-1/4"></div>
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center space-x-4">
              <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
              <div className="h-4 bg-gray-200 rounded w-20"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    const getErrorMessage = (error: Error) => {
      const message = error.message.toLowerCase();
      
      if (message.includes('network') || message.includes('fetch')) {
        return 'Network connection error. Please check your internet connection and try again.';
      } else if (message.includes('rate limit') || message.includes('too many requests')) {
        return 'Too many requests. Please wait a moment and try again.';
      } else if (message.includes('unauthorized') || message.includes('api key')) {
        return 'API authentication error. Please check your configuration.';
      } else if (message.includes('user operation') || message.includes('transaction not found')) {
        return 'Some transactions may not be visible due to indexing delays. This is normal for recent transactions.';
      } else {
        return error.message || 'An unexpected error occurred while loading transactions.';
      }
    };

    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="text-center py-8">
          <div className="text-red-500 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Failed to load transactions</h3>
          <p className="text-gray-600 mb-4">{getErrorMessage(error)}</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => refetch()}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Try Again
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Refresh Page
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm">
      {/* Header */}
      <div className="p-6 border-b border-gray-100">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Activity</h2>
          <button
            onClick={() => refetch()}
            className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex space-x-1 bg-gray-100 rounded-lg p-1">
          {[
            { key: 'all', label: 'All' },
            { key: 'send', label: 'Sent' },
            { key: 'receive', label: 'Received' },
            { key: 'swap', label: 'Swaps' },
            { key: 'contract', label: 'Contracts' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key as any)}
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                filter === tab.key
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Transaction List */}
      <div className="divide-y divide-gray-100">
        {filteredTransactions.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-gray-400 mb-4">
              <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No transactions found</h3>
            <p className="text-gray-600">Your transaction history will appear here</p>
          </div>
        ) : (
          filteredTransactions.map((transaction: Transaction) => (
            <div
              key={transaction.hash}
              onClick={() => setSelectedTransaction(transaction)}
              className="p-4 hover:bg-gray-50 cursor-pointer transition-colors"
            >
              <div className="flex items-center space-x-4">
                <TransactionIcon type={transaction.transactionType} status={transaction.status} />
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-gray-900 capitalize">
                      {transaction.transactionType}
                    </p>
                    <p className={`text-sm font-semibold ${
                      transaction.transactionType === 'receive' ? 'text-green-600' : 
                      transaction.transactionType === 'send' ? 'text-red-600' : 'text-gray-900'
                    }`}>
                      {transaction.transactionType === 'receive' ? '+' : 
                       transaction.transactionType === 'send' ? '-' : ''}
                      {formatValue(transaction.value)} ETH
                    </p>
                  </div>
                  
                  <div className="flex items-center justify-between mt-1">
                    <p className="text-sm text-gray-600">
                      {getTransactionDescription(transaction)}
                    </p>
                    <p className="text-xs text-gray-500">
                      {new Date(parseInt(transaction.timeStamp) * 1000).toLocaleDateString()}
                    </p>
                  </div>
                  
                  {transaction.status === 'failed' && (
                    <p className="text-xs text-red-600 mt-1">Failed</p>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Transaction Detail Modal */}
      <TransactionDetailModal
        transaction={selectedTransaction!}
        isOpen={!!selectedTransaction}
        onClose={() => setSelectedTransaction(null)}
      />
    </div>
  );
};
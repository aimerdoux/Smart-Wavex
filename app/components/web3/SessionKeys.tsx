"use client";

import React, { useState, useEffect } from "react";
import { useSessionKeys, type SessionKeyPermission } from "../../hooks/web3/useSessionKeys";
import { useSmartAccountClient } from "@account-kit/react";
import { type Address, parseUnits } from "viem";
import { formatAddress } from "@/lib/utils";

export const SessionKeys: React.FC = () => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedPermissionType, setSelectedPermissionType] = useState<"erc20" | "eth">("erc20");
  const [tokenAddress, setTokenAddress] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [expirationHours, setExpirationHours] = useState("24");
  
  const { client } = useSmartAccountClient({});
  const {
    createSession,
    revokeSession,
    getActiveSessions,
    createERC20TransferPermission,
    createETHTransferPermission,
    activeSessions,
    isLoading,
    error,
  } = useSessionKeys();

  useEffect(() => {
    if (client?.account?.address) {
      getActiveSessions();
    }
  }, [client?.account?.address, getActiveSessions]);

  const [createError, setCreateError] = useState<string>("");
  const [isCreating, setIsCreating] = useState(false);

  const validateInputs = () => {
    setCreateError("");

    if (!maxAmount || parseFloat(maxAmount) <= 0) {
      setCreateError("Please enter a valid maximum amount greater than 0");
      return false;
    }

    if (selectedPermissionType === "erc20") {
      if (!tokenAddress) {
        setCreateError("Please enter a token address");
        return false;
      }
      
      // Basic address validation
      if (!/^0x[a-fA-F0-9]{40}$/.test(tokenAddress)) {
        setCreateError("Please enter a valid Ethereum address");
        return false;
      }
    }

    const hours = parseInt(expirationHours);
    if (isNaN(hours) || hours <= 0 || hours > 8760) { // Max 1 year
      setCreateError("Expiration must be between 1 and 8760 hours (1 year)");
      return false;
    }

    return true;
  };

  const handleCreateSession = async () => {
    if (!validateInputs()) {
      return;
    }

    setIsCreating(true);
    setCreateError("");

    try {
      // Use parseUnits for proper precision handling
      const amount = parseUnits(maxAmount, 18); // Convert to wei with 18 decimals
      let permissions: SessionKeyPermission[];

      if (selectedPermissionType === "erc20") {
        permissions = [createERC20TransferPermission(tokenAddress as Address, amount)];
      } else {
        permissions = [createETHTransferPermission(amount)];
      }

      const expirationTime = Math.floor(Date.now() / 1000) + (parseInt(expirationHours) * 3600);

      const session = await createSession({
        permissions,
        expirationTime,
      });

      if (session) {
        setShowCreateModal(false);
        setTokenAddress("");
        setMaxAmount("");
        setExpirationHours("24");
        setCreateError("");
        // Show success message in a better way
        alert("Session key created successfully!");
        getActiveSessions(); // Refresh the list
      }
    } catch (err: any) {
      console.error("Failed to create session:", err);
      
      // Provide more specific error messages
      let errorMessage = "Failed to create session key";
      
      if (err?.message) {
        const message = err.message.toLowerCase();
        if (message.includes('user rejected') || message.includes('user denied')) {
          errorMessage = "Transaction was rejected by user";
        } else if (message.includes('insufficient funds') || message.includes('balance')) {
          errorMessage = "Insufficient funds to create session key";
        } else if (message.includes('network') || message.includes('rpc')) {
          errorMessage = "Network error. Please check your connection and try again";
        } else if (message.includes('bigint')) {
          errorMessage = "Invalid amount format. Please try a different value";
        } else {
          errorMessage = `Error: ${err.message}`;
        }
      }
      
      setCreateError(errorMessage);
    } finally {
      setIsCreating(false);
    }
  };

  const handleRevokeSession = async (sessionKey: Address) => {
    if (confirm("Are you sure you want to revoke this session key?")) {
      const success = await revokeSession(sessionKey);
      if (success) {
        alert("Session key revoked successfully!");
      }
    }
  };



  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleString();
  };

  const isExpired = (expiresAt: number) => {
    return Date.now() / 1000 > expiresAt;
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-gray-900">Session Keys</h2>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          Create Session Key
        </button>
      </div>

      {/* Session Keys Description */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <span className="text-2xl">🔐</span>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-blue-800">About Session Keys</h3>
            <p className="text-sm text-blue-700">
              Session keys allow secure, time-limited access to your wallet with specific permissions. 
              They enable automated transactions and improved user experience without exposing your main private key.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {/* Active Sessions List */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium text-gray-900">Active Sessions</h3>
        
        {isLoading ? (
          <div className="animate-pulse space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
        ) : activeSessions.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <span className="text-4xl mb-2 block">🔑</span>
            <p>No active session keys</p>
            <p className="text-sm">Create a session key to get started</p>
          </div>
        ) : (
          activeSessions.map((session, index) => (
            <div
              key={`${session.sessionKey}-${index}`}
              className={`border rounded-lg p-4 ${
                !session.isActive || isExpired(session.expiresAt)
                  ? "border-red-200 bg-red-50"
                  : "border-gray-200 bg-white"
              }`}
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="font-medium text-gray-900">
                      {formatAddress(session.sessionKey)}
                    </span>
                    <span
                      className={`px-2 py-1 text-xs rounded-full ${
                        session.isActive && !isExpired(session.expiresAt)
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {session.isActive && !isExpired(session.expiresAt) ? "Active" : "Inactive"}
                    </span>
                  </div>
                  
                  <div className="text-sm text-gray-600 space-y-1">
                    <p>Expires: {formatDate(session.expiresAt)}</p>
                    <p>Permissions: {session.permissions.length} rule(s)</p>
                    
                    {/* Show permission details */}
                    <div className="mt-2">
                      {session.permissions.map((permission, permIndex) => (
                        <div key={permIndex} className="text-xs bg-gray-100 rounded p-2 mt-1">
                          <p><strong>Target:</strong> {formatAddress(permission.target)}</p>
                          <p><strong>Value Limit:</strong> {permission.valueLimit.toString()} wei</p>
                          {permission.rules && (
                            <p>
                              <strong>Rules:</strong> {permission.rules.runs} runs per {permission.rules.interval}s
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                
                {session.isActive && !isExpired(session.expiresAt) && (
                  <button
                    onClick={() => handleRevokeSession(session.sessionKey)}
                    className="text-red-600 hover:text-red-800 text-sm font-medium"
                  >
                    Revoke
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Session Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Create Session Key</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>
            
            <div className="space-y-4">
              {/* Permission Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Permission Type
                </label>
                <select
                  value={selectedPermissionType}
                  onChange={(e) => setSelectedPermissionType(e.target.value as "erc20" | "eth")}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                >
                  <option value="erc20">ERC20 Token Transfer</option>
                  <option value="eth">ETH Transfer</option>
                </select>
              </div>

              {/* Token Address (only for ERC20) */}
              {selectedPermissionType === "erc20" && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Token Address
                  </label>
                  <input
                    type="text"
                    value={tokenAddress}
                    onChange={(e) => setTokenAddress(e.target.value)}
                    placeholder="0x..."
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  />
                </div>
              )}

              {/* Max Amount */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Maximum Amount ({selectedPermissionType === "erc20" ? "Tokens" : "ETH"})
                </label>
                <input
                  type="number"
                  value={maxAmount}
                  onChange={(e) => setMaxAmount(e.target.value)}
                  placeholder="0.0"
                  step="0.000001"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                />
              </div>

              {/* Expiration */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Expiration (hours)
                </label>
                <select
                  value={expirationHours}
                  onChange={(e) => setExpirationHours(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                >
                  <option value="1">1 hour</option>
                  <option value="6">6 hours</option>
                  <option value="24">24 hours</option>
                  <option value="168">1 week</option>
                  <option value="720">1 month</option>
                </select>
              </div>

              {/* Error Display */}
              {createError && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <p className="text-red-700 text-sm">{createError}</p>
                </div>
              )}

              {/* Buttons */}
              <div className="flex space-x-3 pt-4">
                <button
                  onClick={() => {
                    setShowCreateModal(false);
                    setCreateError("");
                  }}
                  disabled={isCreating}
                  className="flex-1 border border-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateSession}
                  disabled={isCreating}
                  className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center"
                >
                  {isCreating ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Creating...
                    </>
                  ) : (
                    "Create"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
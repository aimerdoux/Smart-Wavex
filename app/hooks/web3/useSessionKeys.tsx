"use client";

import { useState, useCallback } from "react";
import { useSmartAccountClient } from "@account-kit/react";
import { type Address, type Hex } from "viem";

export interface SessionKeyPermission {
  target: Address;
  valueLimit: bigint;
  sig: Hex;
  rules?: {
    interval?: number;
    runs?: number;
  };
}

export interface SessionKeyData {
  sessionKey: Address;
  permissions: SessionKeyPermission[];
  expiresAt: number;
  isActive: boolean;
}

export interface CreateSessionParams {
  permissions: SessionKeyPermission[];
  expirationTime?: number; // Unix timestamp
}

export const useSessionKeys = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeSessions, setActiveSessions] = useState<SessionKeyData[]>([]);
  const { client } = useSmartAccountClient({});

  const createSession = useCallback(async (params: CreateSessionParams): Promise<SessionKeyData | null> => {
    if (!client?.account?.address) {
      setError("Wallet not connected");
      return null;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Default expiration to 24 hours from now if not specified
      const expirationTime = params.expirationTime || Math.floor(Date.now() / 1000) + 86400;

      // Convert BigInt values to strings for JSON serialization
      const serializedPermissions = params.permissions.map(permission => ({
        ...permission,
        valueLimit: permission.valueLimit.toString(),
      }));

      // Call Alchemy's session key creation API
      const response = await fetch('/api/session-keys/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          account: client.account.address,
          permissions: serializedPermissions,
          expirationTime,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to create session: ${response.statusText}`);
      }

      const sessionData = await response.json();
      
      const newSession: SessionKeyData = {
        sessionKey: sessionData.sessionKey,
        permissions: params.permissions,
        expiresAt: expirationTime,
        isActive: true,
      };

      setActiveSessions(prev => [...prev, newSession]);
      return newSession;

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to create session";
      setError(errorMessage);
      console.error("Session creation error:", err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [client]);

  const revokeSession = useCallback(async (sessionKey: Address): Promise<boolean> => {
    if (!client?.account?.address) {
      setError("Wallet not connected");
      return false;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/session-keys/revoke', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          account: client.account.address,
          sessionKey,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to revoke session: ${response.statusText}`);
      }

      // Remove from active sessions
      setActiveSessions(prev => 
        prev.map(session => 
          session.sessionKey === sessionKey 
            ? { ...session, isActive: false }
            : session
        )
      );

      return true;

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to revoke session";
      setError(errorMessage);
      console.error("Session revocation error:", err);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [client]);

  const getActiveSessions = useCallback(async (): Promise<SessionKeyData[]> => {
    if (!client?.account?.address) {
      setError("Wallet not connected");
      return [];
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/session-keys/list?account=${client.account.address}`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch sessions: ${response.statusText}`);
      }

      const sessions = await response.json();
      setActiveSessions(sessions);
      return sessions;

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to fetch sessions";
      setError(errorMessage);
      console.error("Session fetch error:", err);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [client]);

  const executeWithSession = useCallback(async (
    sessionKey: Address,
    target: Address,
    data: Hex,
    value: bigint = 0n
  ): Promise<Hex | null> => {
    if (!client?.account?.address) {
      setError("Wallet not connected");
      return null;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/session-keys/execute', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          account: client.account.address,
          sessionKey,
          target,
          data,
          value: value.toString(), // Convert BigInt to string
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to execute with session: ${response.statusText}`);
      }

      const result = await response.json();
      return result.transactionHash;

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to execute with session";
      setError(errorMessage);
      console.error("Session execution error:", err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [client]);

  // Helper function to create common permission types
  const createERC20TransferPermission = useCallback((
    tokenAddress: Address,
    maxAmount: bigint
  ): SessionKeyPermission => {
    return {
      target: tokenAddress,
      valueLimit: 0n, // ERC20 transfers don't send ETH
      sig: "0xa9059cbb" as Hex, // transfer(address,uint256) function selector
      rules: {
        interval: 3600, // 1 hour
        runs: 10, // Max 10 transfers per hour
      },
    };
  }, []);

  const createETHTransferPermission = useCallback((
    maxAmount: bigint
  ): SessionKeyPermission => {
    return {
      target: "0x0000000000000000000000000000000000000000" as Address, // ETH transfers
      valueLimit: maxAmount,
      sig: "0x" as Hex, // No function call for ETH transfers
      rules: {
        interval: 3600, // 1 hour
        runs: 5, // Max 5 ETH transfers per hour
      },
    };
  }, []);

  return {
    createSession,
    revokeSession,
    getActiveSessions,
    executeWithSession,
    createERC20TransferPermission,
    createETHTransferPermission,
    activeSessions,
    isLoading,
    error,
  };
};
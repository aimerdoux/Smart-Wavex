import { NextRequest, NextResponse } from 'next/server';
import { createPublicClient, http, encodeFunctionData, keccak256, toHex } from 'viem';
import { arbitrumSepolia } from 'viem/chains';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';

interface SessionKeyPermission {
  target: string;
  selector: string;
  maxValuePerUse: string;
  validUntil: number;
  validAfter: number;
}

interface CreateSessionKeyRequest {
  smartAccountAddress: string;
  permissions: SessionKeyPermission[];
  validityPeriod?: number; // in seconds, default 24 hours
  sessionName?: string;
}

interface SessionKeyData {
  sessionKeyAddress: string;
  privateKey: string;
  permissions: SessionKeyPermission[];
  validUntil: number;
  validAfter: number;
  sessionId: string;
  smartAccountAddress: string;
}

interface SessionKeyResponse {
  success: boolean;
  data?: SessionKeyData;
  error?: string;
}

interface ValidateSessionKeyRequest {
  sessionKeyAddress: string;
  smartAccountAddress: string;
  target: string;
  selector: string;
  value?: string;
}

const publicClient = createPublicClient({
  chain: arbitrumSepolia,
  transport: http(`https://arb-sepolia.g.alchemy.com/v2/${process.env.NEXT_PUBLIC_ALCHEMY_API_KEY}`)
});

// Session Key Manager ABI (simplified)
const SESSION_KEY_MANAGER_ABI = [
  {
    name: 'setSessionKey',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'sessionKey', type: 'address' },
      { name: 'permissions', type: 'bytes' },
      { name: 'validUntil', type: 'uint256' },
      { name: 'validAfter', type: 'uint256' }
    ],
    outputs: []
  },
  {
    name: 'validateSessionKey',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'sessionKey', type: 'address' },
      { name: 'target', type: 'address' },
      { name: 'selector', type: 'bytes4' },
      { name: 'value', type: 'uint256' }
    ],
    outputs: [{ name: 'valid', type: 'bool' }]
  },
  {
    name: 'revokeSessionKey',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'sessionKey', type: 'address' }
    ],
    outputs: []
  }
] as const;

// Create a new session key
export async function POST(request: NextRequest): Promise<NextResponse<SessionKeyResponse>> {
  try {
    const body: CreateSessionKeyRequest = await request.json();
    const { smartAccountAddress, permissions, validityPeriod = 86400, sessionName } = body;

    if (!smartAccountAddress || !permissions || permissions.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Smart account address and permissions are required' },
        { status: 400 }
      );
    }

    // Validate permissions
    const validationResult = validatePermissions(permissions);
    if (!validationResult.valid) {
      return NextResponse.json(
        { success: false, error: validationResult.error },
        { status: 400 }
      );
    }

    // Generate a new session key
    const sessionPrivateKey = generatePrivateKey();
    const sessionAccount = privateKeyToAccount(sessionPrivateKey);
    const sessionKeyAddress = sessionAccount.address;

    // Set validity period
    const now = Math.floor(Date.now() / 1000);
    const validAfter = now;
    const validUntil = now + validityPeriod;

    // Generate session ID
    const sessionId = generateSessionId(smartAccountAddress, sessionKeyAddress, validAfter);

    // Encode permissions for the smart contract
    const encodedPermissions = encodePermissions(permissions);

    // Create the session key data
    const sessionKeyData: SessionKeyData = {
      sessionKeyAddress,
      privateKey: sessionPrivateKey,
      permissions,
      validUntil,
      validAfter,
      sessionId,
      smartAccountAddress
    };

    // Store session key data (in a real implementation, this would be stored securely)
    await storeSessionKey(sessionId, sessionKeyData);

    // Return the session key data (excluding private key for security)
    const responseData = {
      ...sessionKeyData,
      privateKey: '***REDACTED***' // Don't expose private key in response
    };

    return NextResponse.json({
      success: true,
      data: responseData
    });

  } catch (error) {
    console.error('Session key creation error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create session key' },
      { status: 500 }
    );
  }
}

// Validate a session key
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const sessionKeyAddress = searchParams.get('sessionKeyAddress');
    const smartAccountAddress = searchParams.get('smartAccountAddress');
    const target = searchParams.get('target');
    const selector = searchParams.get('selector');
    const value = searchParams.get('value') || '0';

    if (!sessionKeyAddress || !smartAccountAddress || !target || !selector) {
      return NextResponse.json(
        { success: false, error: 'Missing required parameters' },
        { status: 400 }
      );
    }

    // Validate the session key
    const isValid = await validateSessionKey({
      sessionKeyAddress,
      smartAccountAddress,
      target,
      selector,
      value
    });

    // Get session key details
    const sessionData = await getSessionKeyData(sessionKeyAddress, smartAccountAddress);

    return NextResponse.json({
      success: true,
      data: {
        valid: isValid,
        sessionData: sessionData ? {
          ...sessionData,
          privateKey: undefined // Don't expose private key
        } : null
      }
    });

  } catch (error) {
    console.error('Session key validation error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to validate session key' },
      { status: 500 }
    );
  }
}

// Revoke a session key
export async function DELETE(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const sessionKeyAddress = searchParams.get('sessionKeyAddress');
    const smartAccountAddress = searchParams.get('smartAccountAddress');

    if (!sessionKeyAddress || !smartAccountAddress) {
      return NextResponse.json(
        { success: false, error: 'Session key address and smart account address are required' },
        { status: 400 }
      );
    }

    // Revoke the session key
    const revoked = await revokeSessionKey(sessionKeyAddress, smartAccountAddress);

    if (!revoked) {
      return NextResponse.json(
        { success: false, error: 'Failed to revoke session key' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: { revoked: true }
    });

  } catch (error) {
    console.error('Session key revocation error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to revoke session key' },
      { status: 500 }
    );
  }
}

function validatePermissions(permissions: SessionKeyPermission[]): { valid: boolean; error?: string } {
  for (const permission of permissions) {
    // Validate target address
    if (!/^0x[a-fA-F0-9]{40}$/.test(permission.target)) {
      return { valid: false, error: `Invalid target address: ${permission.target}` };
    }

    // Validate selector (4 bytes)
    if (!/^0x[a-fA-F0-9]{8}$/.test(permission.selector)) {
      return { valid: false, error: `Invalid selector: ${permission.selector}` };
    }

    // Validate timestamps
    if (permission.validAfter >= permission.validUntil) {
      return { valid: false, error: 'validAfter must be less than validUntil' };
    }

    // Validate max value
    try {
      BigInt(permission.maxValuePerUse);
    } catch (error) {
      return { valid: false, error: `Invalid maxValuePerUse: ${permission.maxValuePerUse}` };
    }
  }

  return { valid: true };
}

function encodePermissions(permissions: SessionKeyPermission[]): string {
  // This is a simplified encoding. In a real implementation, you would
  // encode according to your session key manager contract's requirements
  const encoded = permissions.map(p => ({
    target: p.target,
    selector: p.selector,
    maxValuePerUse: p.maxValuePerUse,
    validUntil: p.validUntil,
    validAfter: p.validAfter
  }));

  return toHex(JSON.stringify(encoded));
}

function generateSessionId(smartAccountAddress: string, sessionKeyAddress: string, validAfter: number): string {
  const data = `${smartAccountAddress}${sessionKeyAddress}${validAfter}`;
  return keccak256(toHex(data));
}

async function storeSessionKey(sessionId: string, sessionData: SessionKeyData): Promise<void> {
  // In a real implementation, this would store the session key data in a secure database
  // For now, we'll use a simple in-memory store (this is not production-ready)
  
  // You would typically store this in:
  // - Redis for temporary storage
  // - Encrypted database for persistent storage
  // - Hardware Security Module (HSM) for high-security applications
  
  console.log(`Storing session key ${sessionId}:`, {
    ...sessionData,
    privateKey: '***REDACTED***'
  });
}

async function getSessionKeyData(sessionKeyAddress: string, smartAccountAddress: string): Promise<SessionKeyData | null> {
  // In a real implementation, this would retrieve the session key data from storage
  // For now, return null as we don't have persistent storage
  
  console.log(`Retrieving session key data for ${sessionKeyAddress} on ${smartAccountAddress}`);
  return null;
}

async function validateSessionKey(params: ValidateSessionKeyRequest): Promise<boolean> {
  try {
    const { sessionKeyAddress, smartAccountAddress, target, selector, value } = params;

    // Check if session key exists and is valid
    const sessionData = await getSessionKeyData(sessionKeyAddress, smartAccountAddress);
    
    if (!sessionData) {
      return false;
    }

    // Check validity period
    const now = Math.floor(Date.now() / 1000);
    if (now < sessionData.validAfter || now > sessionData.validUntil) {
      return false;
    }

    // Check permissions
    const hasPermission = sessionData.permissions.some(permission => {
      return (
        permission.target.toLowerCase() === target.toLowerCase() &&
        permission.selector.toLowerCase() === selector.toLowerCase() &&
        BigInt(value || '0') <= BigInt(permission.maxValuePerUse) &&
        now >= permission.validAfter &&
        now <= permission.validUntil
      );
    });

    return hasPermission;

  } catch (error) {
    console.error('Session key validation failed:', error);
    return false;
  }
}

async function revokeSessionKey(sessionKeyAddress: string, smartAccountAddress: string): Promise<boolean> {
  try {
    // In a real implementation, this would:
    // 1. Remove the session key from storage
    // 2. Call the smart contract to revoke the session key on-chain
    // 3. Update any relevant caches or indexes

    console.log(`Revoking session key ${sessionKeyAddress} for ${smartAccountAddress}`);
    
    // For now, just return true as we don't have persistent storage
    return true;

  } catch (error) {
    console.error('Session key revocation failed:', error);
    return false;
  }
}
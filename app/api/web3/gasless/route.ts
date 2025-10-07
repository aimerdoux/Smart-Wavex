import { NextRequest, NextResponse } from 'next/server';
import { createPublicClient, http, encodeFunctionData, parseUnits } from 'viem';
import { arbitrumSepolia } from 'viem/chains';

interface GaslessTransactionRequest {
  walletAddress: string;
  transactions: {
    to: string;
    data: string;
    value?: string;
  }[];
  type: 'erc20_transfer' | 'contract_call' | 'batch';
  metadata?: {
    tokenAddress?: string;
    recipient?: string;
    amount?: string;
    decimals?: number;
  };
}

interface GaslessTransactionResponse {
  success: boolean;
  data?: {
    userOpHash: string;
    transactionHash?: string;
    sponsored: boolean;
    gasEstimate?: string;
  };
  error?: string;
}

const publicClient = createPublicClient({
  chain: arbitrumSepolia,
  transport: http(`https://arb-sepolia.g.alchemy.com/v2/${process.env.NEXT_PUBLIC_ALCHEMY_API_KEY}`)
});

// ERC20 ABI for transfers
const ERC20_ABI = [
  {
    name: 'transfer',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'to', type: 'address' },
      { name: 'amount', type: 'uint256' }
    ],
    outputs: [{ name: '', type: 'bool' }]
  },
  {
    name: 'balanceOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }]
  }
] as const;

export async function POST(request: NextRequest): Promise<NextResponse<GaslessTransactionResponse>> {
  try {
    const body: GaslessTransactionRequest = await request.json();
    const { walletAddress, transactions, type, metadata } = body;

    if (!walletAddress || !transactions || transactions.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Wallet address and transactions are required' },
        { status: 400 }
      );
    }

    // Validate transaction data based on type
    if (type === 'erc20_transfer' && metadata) {
      const validationResult = await validateERC20Transfer(metadata);
      if (!validationResult.valid) {
        return NextResponse.json(
          { success: false, error: validationResult.error },
          { status: 400 }
        );
      }
    }

    // Check if transaction is eligible for gas sponsorship
    const sponsorshipEligible = await checkSponsorshipEligibility(walletAddress, transactions, type);
    
    if (!sponsorshipEligible.eligible) {
      return NextResponse.json(
        { success: false, error: sponsorshipEligible.reason },
        { status: 400 }
      );
    }

    // Estimate gas for the transaction
    const gasEstimate = await estimateGas(walletAddress, transactions);

    // Submit the transaction through Alchemy's User Operation API
    const userOpResult = await submitUserOperation(walletAddress, transactions, gasEstimate);

    if (!userOpResult.success) {
      return NextResponse.json(
        { success: false, error: userOpResult.error },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        userOpHash: userOpResult.userOpHash!,
        transactionHash: userOpResult.transactionHash,
        sponsored: true,
        gasEstimate: gasEstimate.toString()
      }
    });

  } catch (error) {
    console.error('Gasless transaction error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to process gasless transaction' },
      { status: 500 }
    );
  }
}

async function validateERC20Transfer(metadata: any): Promise<{ valid: boolean; error?: string }> {
  const { tokenAddress, recipient, amount, decimals } = metadata;

  if (!tokenAddress || !recipient || !amount || !decimals) {
    return { valid: false, error: 'Missing required ERC20 transfer parameters' };
  }

  // Validate addresses
  if (!/^0x[a-fA-F0-9]{40}$/.test(tokenAddress) || !/^0x[a-fA-F0-9]{40}$/.test(recipient)) {
    return { valid: false, error: 'Invalid address format' };
  }

  // Validate amount
  try {
    const amountBigInt = parseUnits(amount, decimals);
    if (amountBigInt <= 0n) {
      return { valid: false, error: 'Amount must be greater than 0' };
    }
  } catch (error) {
    return { valid: false, error: 'Invalid amount format' };
  }

  return { valid: true };
}

async function checkSponsorshipEligibility(
  walletAddress: string,
  transactions: any[],
  type: string
): Promise<{ eligible: boolean; reason?: string }> {
  try {
    // Check with Alchemy's Gas Manager API
    const response = await fetch(
      `https://arb-sepolia.g.alchemy.com/v2/${process.env.NEXT_PUBLIC_ALCHEMY_API_KEY}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'alchemy_requestGasAndPaymasterAndData',
          params: [
            {
              policyId: process.env.NEXT_PUBLIC_ALCHEMY_POLICY_ID,
              entryPoint: '0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789',
              userOperation: {
                sender: walletAddress,
                callData: transactions[0].data,
                // Add other required UserOperation fields
              }
            }
          ]
        })
      }
    );

    const result = await response.json();
    
    if (result.error) {
      return { 
        eligible: false, 
        reason: result.error.message || 'Transaction not eligible for sponsorship' 
      };
    }

    return { eligible: true };

  } catch (error) {
    console.error('Sponsorship eligibility check failed:', error);
    return { 
      eligible: false, 
      reason: 'Unable to verify sponsorship eligibility' 
    };
  }
}

async function estimateGas(walletAddress: string, transactions: any[]): Promise<bigint> {
  try {
    // For simple transactions, estimate gas using the public client
    if (transactions.length === 1) {
      const tx = transactions[0];
      const gasEstimate = await publicClient.estimateGas({
        account: walletAddress as `0x${string}`,
        to: tx.to as `0x${string}`,
        data: tx.data as `0x${string}`,
        value: tx.value ? BigInt(tx.value) : undefined
      });
      
      return gasEstimate;
    }

    // For batch transactions, sum up individual estimates
    let totalGas = 0n;
    for (const tx of transactions) {
      const gasEstimate = await publicClient.estimateGas({
        account: walletAddress as `0x${string}`,
        to: tx.to as `0x${string}`,
        data: tx.data as `0x${string}`,
        value: tx.value ? BigInt(tx.value) : undefined
      });
      totalGas += gasEstimate;
    }

    return totalGas;

  } catch (error) {
    console.error('Gas estimation failed:', error);
    // Return a default estimate if calculation fails
    return BigInt(100000);
  }
}

async function submitUserOperation(
  walletAddress: string,
  transactions: any[],
  gasEstimate: bigint
): Promise<{ success: boolean; userOpHash?: string; transactionHash?: string; error?: string }> {
  try {
    // This is a simplified example. In a real implementation, you would:
    // 1. Build a proper UserOperation
    // 2. Sign it with the smart account
    // 3. Submit it through Alchemy's bundler

    const response = await fetch(
      `https://arb-sepolia.g.alchemy.com/v2/${process.env.NEXT_PUBLIC_ALCHEMY_API_KEY}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'eth_sendUserOperation',
          params: [
            {
              sender: walletAddress,
              nonce: '0x0', // Should be fetched from the smart account
              initCode: '0x',
              callData: transactions[0].data,
              callGasLimit: `0x${gasEstimate.toString(16)}`,
              verificationGasLimit: '0x186a0',
              preVerificationGas: '0x5208',
              maxFeePerGas: '0x59682f00',
              maxPriorityFeePerGas: '0x59682f00',
              paymasterAndData: '0x', // Will be filled by the paymaster
              signature: '0x' // Will be filled after signing
            },
            '0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789' // EntryPoint address
          ]
        })
      }
    );

    const result = await response.json();

    if (result.error) {
      return { 
        success: false, 
        error: result.error.message || 'Failed to submit user operation' 
      };
    }

    return {
      success: true,
      userOpHash: result.result,
      // transactionHash will be available after the operation is included in a block
    };

  } catch (error) {
    console.error('User operation submission failed:', error);
    return { 
      success: false, 
      error: 'Failed to submit user operation' 
    };
  }
}

// Helper endpoint to check transaction status
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const userOpHash = searchParams.get('userOpHash');

    if (!userOpHash) {
      return NextResponse.json(
        { success: false, error: 'UserOperation hash is required' },
        { status: 400 }
      );
    }

    // Check the status of the user operation
    const response = await fetch(
      `https://arb-sepolia.g.alchemy.com/v2/${process.env.NEXT_PUBLIC_ALCHEMY_API_KEY}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'eth_getUserOperationReceipt',
          params: [userOpHash]
        })
      }
    );

    const result = await response.json();

    return NextResponse.json({
      success: true,
      data: result.result
    });

  } catch (error) {
    console.error('Status check error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to check transaction status' },
      { status: 500 }
    );
  }
}
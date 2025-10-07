import { NextRequest, NextResponse } from 'next/server';
import { createPublicClient, http, formatUnits } from 'viem';
import { arbitrumSepolia } from 'viem/chains';

interface BalanceRequest {
  walletAddress: string;
  tokenAddresses?: string[];
  includeNative?: boolean;
}

interface TokenBalance {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  balance: string;
  formattedBalance: string;
  usdValue?: number;
}

interface BalanceResponse {
  success: boolean;
  data?: {
    nativeBalance?: TokenBalance;
    tokenBalances: TokenBalance[];
    totalUsdValue?: number;
  };
  error?: string;
}

const publicClient = createPublicClient({
  chain: arbitrumSepolia,
  transport: http(`https://arb-sepolia.g.alchemy.com/v2/${process.env.NEXT_PUBLIC_ALCHEMY_API_KEY}`)
});

// ERC20 ABI for balance and metadata queries
const ERC20_ABI = [
  {
    name: 'balanceOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }]
  },
  {
    name: 'decimals',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint8' }]
  },
  {
    name: 'symbol',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'string' }]
  },
  {
    name: 'name',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'string' }]
  }
] as const;

export async function POST(request: NextRequest): Promise<NextResponse<BalanceResponse>> {
  try {
    const body: BalanceRequest = await request.json();
    const { walletAddress, tokenAddresses = [], includeNative = true } = body;

    if (!walletAddress) {
      return NextResponse.json(
        { success: false, error: 'Wallet address is required' },
        { status: 400 }
      );
    }

    const results: {
      nativeBalance?: TokenBalance;
      tokenBalances: TokenBalance[];
      totalUsdValue?: number;
    } = {
      tokenBalances: []
    };

    // Get native token balance (ETH)
    if (includeNative) {
      try {
        const nativeBalance = await publicClient.getBalance({
          address: walletAddress as `0x${string}`
        });

        results.nativeBalance = {
          address: '0x0000000000000000000000000000000000000000',
          symbol: 'ETH',
          name: 'Ethereum',
          decimals: 18,
          balance: nativeBalance.toString(),
          formattedBalance: formatUnits(nativeBalance, 18)
        };
      } catch (error) {
        console.error('Error fetching native balance:', error);
      }
    }

    // Get ERC20 token balances
    if (tokenAddresses.length > 0) {
      const tokenBalancePromises = tokenAddresses.map(async (tokenAddress) => {
        try {
          const [balance, decimals, symbol, name] = await Promise.all([
            publicClient.readContract({
              address: tokenAddress as `0x${string}`,
              abi: ERC20_ABI,
              functionName: 'balanceOf',
              args: [walletAddress as `0x${string}`]
            }),
            publicClient.readContract({
              address: tokenAddress as `0x${string}`,
              abi: ERC20_ABI,
              functionName: 'decimals'
            }),
            publicClient.readContract({
              address: tokenAddress as `0x${string}`,
              abi: ERC20_ABI,
              functionName: 'symbol'
            }),
            publicClient.readContract({
              address: tokenAddress as `0x${string}`,
              abi: ERC20_ABI,
              functionName: 'name'
            })
          ]);

          return {
            address: tokenAddress,
            symbol: symbol as string,
            name: name as string,
            decimals: decimals as number,
            balance: (balance as bigint).toString(),
            formattedBalance: formatUnits(balance as bigint, decimals as number)
          };
        } catch (error) {
          console.error(`Error fetching balance for token ${tokenAddress}:`, error);
          return null;
        }
      });

      const tokenBalances = await Promise.all(tokenBalancePromises);
      results.tokenBalances = tokenBalances.filter(Boolean) as TokenBalance[];
    }

    // Use Alchemy's enhanced API for comprehensive token data
    try {
      const alchemyResponse = await fetch(
        `https://arb-sepolia.g.alchemy.com/v2/${process.env.NEXT_PUBLIC_ALCHEMY_API_KEY}/getTokenBalances`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            address: walletAddress,
            contractAddresses: tokenAddresses.length > 0 ? tokenAddresses : undefined
          })
        }
      );

      if (alchemyResponse.ok) {
        const alchemyData = await alchemyResponse.json();
        
        // Merge Alchemy data with our results
        if (alchemyData.tokenBalances) {
          const enhancedBalances = await Promise.all(
            alchemyData.tokenBalances
              .filter((token: any) => token.tokenBalance !== '0x0')
              .map(async (token: any) => {
                try {
                  const [symbol, name, decimals] = await Promise.all([
                    publicClient.readContract({
                      address: token.contractAddress as `0x${string}`,
                      abi: ERC20_ABI,
                      functionName: 'symbol'
                    }),
                    publicClient.readContract({
                      address: token.contractAddress as `0x${string}`,
                      abi: ERC20_ABI,
                      functionName: 'name'
                    }),
                    publicClient.readContract({
                      address: token.contractAddress as `0x${string}`,
                      abi: ERC20_ABI,
                      functionName: 'decimals'
                    })
                  ]);

                  const balance = BigInt(token.tokenBalance);
                  
                  return {
                    address: token.contractAddress,
                    symbol: symbol as string,
                    name: name as string,
                    decimals: decimals as number,
                    balance: balance.toString(),
                    formattedBalance: formatUnits(balance, decimals as number)
                  };
                } catch (error) {
                  console.error(`Error processing token ${token.contractAddress}:`, error);
                  return null;
                }
              })
          );

          // Replace or merge with enhanced data
          results.tokenBalances = enhancedBalances.filter(Boolean) as TokenBalance[];
        }
      }
    } catch (error) {
      console.error('Error fetching from Alchemy API:', error);
      // Continue with basic data if Alchemy fails
    }

    return NextResponse.json({
      success: true,
      data: results
    });

  } catch (error) {
    console.error('Balance fetch error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch balances' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest): Promise<NextResponse<BalanceResponse>> {
  try {
    const { searchParams } = new URL(request.url);
    const walletAddress = searchParams.get('address');
    const includeNative = searchParams.get('includeNative') !== 'false';

    if (!walletAddress) {
      return NextResponse.json(
        { success: false, error: 'Wallet address is required' },
        { status: 400 }
      );
    }

    // For GET requests, we'll fetch all tokens using Alchemy's API
    return POST(new NextRequest(request.url, {
      method: 'POST',
      body: JSON.stringify({
        walletAddress,
        includeNative
      })
    }));

  } catch (error) {
    console.error('Balance fetch error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch balances' },
      { status: 500 }
    );
  }
}
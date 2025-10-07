import { NextRequest, NextResponse } from 'next/server';
import { createPublicClient, http } from 'viem';
import { arbitrumSepolia } from 'viem/chains';

interface HealthCheckResponse {
  status: 'healthy' | 'unhealthy' | 'degraded';
  timestamp: string;
  version: string;
  uptime: number;
  checks: {
    database: HealthStatus;
    blockchain: HealthStatus;
    alchemy: HealthStatus;
    redis?: HealthStatus;
    external_apis: HealthStatus;
  };
  environment: string;
}

interface HealthStatus {
  status: 'up' | 'down' | 'degraded';
  responseTime?: number;
  error?: string;
  details?: any;
}

const startTime = Date.now();

export async function GET(request: NextRequest): Promise<NextResponse<HealthCheckResponse>> {
  const checkStartTime = Date.now();
  
  try {
    // Run all health checks in parallel
    const [
      databaseCheck,
      blockchainCheck,
      alchemyCheck,
      externalApisCheck
    ] = await Promise.allSettled([
      checkDatabase(),
      checkBlockchain(),
      checkAlchemy(),
      checkExternalApis()
    ]);

    // Process results
    const checks = {
      database: getCheckResult(databaseCheck),
      blockchain: getCheckResult(blockchainCheck),
      alchemy: getCheckResult(alchemyCheck),
      external_apis: getCheckResult(externalApisCheck)
    };

    // Determine overall status
    const overallStatus = determineOverallStatus(checks);
    
    const healthResponse: HealthCheckResponse = {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      version: process.env.APP_VERSION || '1.0.0',
      uptime: Math.floor((Date.now() - startTime) / 1000),
      checks,
      environment: process.env.NODE_ENV || 'development'
    };

    // Return appropriate HTTP status based on health
    const httpStatus = overallStatus === 'healthy' ? 200 : 
                      overallStatus === 'degraded' ? 200 : 503;

    return NextResponse.json(healthResponse, { status: httpStatus });

  } catch (error) {
    console.error('Health check failed:', error);
    
    const errorResponse: HealthCheckResponse = {
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      version: process.env.APP_VERSION || '1.0.0',
      uptime: Math.floor((Date.now() - startTime) / 1000),
      checks: {
        database: { status: 'down', error: 'Health check failed' },
        blockchain: { status: 'down', error: 'Health check failed' },
        alchemy: { status: 'down', error: 'Health check failed' },
        external_apis: { status: 'down', error: 'Health check failed' }
      },
      environment: process.env.NODE_ENV || 'development'
    };

    return NextResponse.json(errorResponse, { status: 503 });
  }
}

async function checkDatabase(): Promise<HealthStatus> {
  const startTime = Date.now();
  
  try {
    // In a real implementation, this would check your database connection
    // For now, simulate a database check
    
    // Simulate database query time
    await new Promise(resolve => setTimeout(resolve, Math.random() * 50));
    
    const responseTime = Date.now() - startTime;
    
    // Mock database status - in production, you would:
    // - Test database connection
    // - Run a simple query
    // - Check connection pool status
    
    return {
      status: 'up',
      responseTime,
      details: {
        connectionPool: 'healthy',
        activeConnections: 5,
        maxConnections: 20
      }
    };

  } catch (error) {
    return {
      status: 'down',
      responseTime: Date.now() - startTime,
      error: error instanceof Error ? error.message : 'Database check failed'
    };
  }
}

async function checkBlockchain(): Promise<HealthStatus> {
  const startTime = Date.now();
  
  try {
    const publicClient = createPublicClient({
      chain: arbitrumSepolia,
      transport: http(`https://arb-sepolia.g.alchemy.com/v2/${process.env.NEXT_PUBLIC_ALCHEMY_API_KEY}`)
    });

    // Test blockchain connectivity by getting the latest block
    const blockNumber = await publicClient.getBlockNumber();
    const responseTime = Date.now() - startTime;

    return {
      status: 'up',
      responseTime,
      details: {
        latestBlock: blockNumber.toString(),
        chain: 'arbitrum-sepolia',
        rpcEndpoint: 'alchemy'
      }
    };

  } catch (error) {
    return {
      status: 'down',
      responseTime: Date.now() - startTime,
      error: error instanceof Error ? error.message : 'Blockchain check failed'
    };
  }
}

async function checkAlchemy(): Promise<HealthStatus> {
  const startTime = Date.now();
  
  try {
    // Test Alchemy API connectivity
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
          method: 'eth_blockNumber',
          params: []
        })
      }
    );

    if (!response.ok) {
      throw new Error(`Alchemy API returned ${response.status}`);
    }

    const data = await response.json();
    const responseTime = Date.now() - startTime;

    if (data.error) {
      throw new Error(data.error.message);
    }

    return {
      status: 'up',
      responseTime,
      details: {
        apiKey: process.env.NEXT_PUBLIC_ALCHEMY_API_KEY ? 'configured' : 'missing',
        latestBlock: data.result,
        endpoint: 'arbitrum-sepolia'
      }
    };

  } catch (error) {
    return {
      status: 'down',
      responseTime: Date.now() - startTime,
      error: error instanceof Error ? error.message : 'Alchemy API check failed'
    };
  }
}

async function checkExternalApis(): Promise<HealthStatus> {
  const startTime = Date.now();
  
  try {
    // Check multiple external APIs that the app depends on
    const checks = await Promise.allSettled([
      // Check CoinGecko API (for token prices)
      fetch('https://api.coingecko.com/api/v3/ping', { 
        method: 'GET',
        signal: AbortSignal.timeout(5000)
      }),
      
      // Check any other external APIs your app uses
      // fetch('https://api.example.com/health', { 
      //   method: 'GET',
      //   signal: AbortSignal.timeout(5000)
      // })
    ]);

    const responseTime = Date.now() - startTime;
    
    // Analyze results
    const failedChecks = checks.filter(check => check.status === 'rejected').length;
    const totalChecks = checks.length;
    
    if (failedChecks === 0) {
      return {
        status: 'up',
        responseTime,
        details: {
          totalApis: totalChecks,
          healthyApis: totalChecks - failedChecks,
          apis: ['coingecko']
        }
      };
    } else if (failedChecks < totalChecks) {
      return {
        status: 'degraded',
        responseTime,
        details: {
          totalApis: totalChecks,
          healthyApis: totalChecks - failedChecks,
          failedApis: failedChecks
        }
      };
    } else {
      return {
        status: 'down',
        responseTime,
        error: 'All external APIs are down'
      };
    }

  } catch (error) {
    return {
      status: 'down',
      responseTime: Date.now() - startTime,
      error: error instanceof Error ? error.message : 'External APIs check failed'
    };
  }
}

function getCheckResult(settledResult: PromiseSettledResult<HealthStatus>): HealthStatus {
  if (settledResult.status === 'fulfilled') {
    return settledResult.value;
  } else {
    return {
      status: 'down',
      error: settledResult.reason instanceof Error ? settledResult.reason.message : 'Check failed'
    };
  }
}

function determineOverallStatus(checks: HealthCheckResponse['checks']): 'healthy' | 'unhealthy' | 'degraded' {
  const statuses = Object.values(checks).map(check => check.status);
  
  // If any critical service is down, mark as unhealthy
  if (checks.database.status === 'down' || checks.blockchain.status === 'down') {
    return 'unhealthy';
  }
  
  // If all services are up, mark as healthy
  if (statuses.every(status => status === 'up')) {
    return 'healthy';
  }
  
  // If some services are degraded but core services are up, mark as degraded
  if (checks.database.status === 'up' && checks.blockchain.status === 'up') {
    return 'degraded';
  }
  
  // Otherwise, mark as unhealthy
  return 'unhealthy';
}

// Detailed health check endpoint
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    const { includeDetails = false } = body;

    // Run the standard health check
    const healthResponse = await GET(request);
    const healthData = await healthResponse.json();

    if (!includeDetails) {
      return NextResponse.json(healthData);
    }

    // Add additional detailed information
    const detailedHealth = {
      ...healthData,
      system: {
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
        memory: {
          used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
          total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
          external: Math.round(process.memoryUsage().external / 1024 / 1024)
        },
        cpu: {
          loadAverage: process.platform !== 'win32' ? require('os').loadavg() : [0, 0, 0]
        }
      },
      environment: {
        nodeEnv: process.env.NODE_ENV,
        hasAlchemyKey: !!process.env.NEXT_PUBLIC_ALCHEMY_API_KEY,
        hasJwtSecret: !!process.env.JWT_SECRET,
        hasPolicyId: !!process.env.NEXT_PUBLIC_ALCHEMY_POLICY_ID
      }
    };

    return NextResponse.json(detailedHealth);

  } catch (error) {
    console.error('Detailed health check failed:', error);
    return NextResponse.json(
      { success: false, error: 'Detailed health check failed' },
      { status: 500 }
    );
  }
}
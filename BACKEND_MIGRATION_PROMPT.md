# Backend Migration Prompt for Unified Web3 Smart Wallet Application

## Overview
This prompt will guide you through migrating your existing backend services to the unified full-stack Web3 smart wallet application. The new architecture integrates Web3 authentication, smart account management, and business logic into a cohesive Next.js API structure.

## Current Project Structure
Your unified project now has the following backend structure:
```
app/api/
├── auth/
│   ├── login/route.ts          # Multi-method authentication (Web2/Web3/Alchemy JWT)
│   └── verify/route.ts         # JWT token verification and session management
├── users/
│   └── profile/route.ts        # User profile management with Web3 integration
├── wallet/
│   └── balance/route.ts        # Native and ERC20 token balance queries
├── web3/
│   ├── gasless/route.ts        # Gasless transaction handling via Alchemy paymaster
│   └── session-keys/route.ts   # Session key management for smart accounts
└── health/route.ts             # System health monitoring with Web3 dependencies

shared/
├── types/web3.ts               # Common Web3 TypeScript interfaces
├── utils/web3.ts               # Web3 utility functions
├── config/networks.ts          # Network configurations and constants
└── contracts/abis.ts           # Contract ABIs and type exports
```

## Migration Checklist

### 1. Authentication System Migration
**Current Implementation:** `app/api/auth/login/route.ts` and `app/api/auth/verify/route.ts`

**What to migrate:**
- [ ] **Web2 Authentication Logic**: Replace placeholder `validateWeb2User()` with your existing user validation
- [ ] **Database Integration**: Connect to your user database for storing Web3 addresses and profiles
- [ ] **JWT Secret Configuration**: Set up proper JWT secrets in environment variables
- [ ] **Session Management**: Integrate with your existing session storage (Redis, database, etc.)
- [ ] **Alchemy JWT Verification**: Implement actual Alchemy JWT validation logic

**Key Integration Points:**
```typescript
// Replace this placeholder in login/route.ts
const validateWeb2User = async (email: string, password: string) => {
  // TODO: Implement actual Web2 user validation
  // Connect to your existing user database
  // Validate credentials
  // Return user data
};

// Replace this placeholder in login/route.ts
const verifyAlchemyJWT = async (token: string) => {
  // TODO: Implement Alchemy JWT verification
  // Use Alchemy's SDK or API to verify the token
  // Extract user information from the verified token
};
```

### 2. User Management Migration
**Current Implementation:** `app/api/users/profile/route.ts`

**What to migrate:**
- [ ] **User Model**: Integrate your existing user schema with Web3 fields
- [ ] **Database Operations**: Replace mock database calls with actual implementations
- [ ] **Profile Data Structure**: Merge existing profile fields with Web3 data
- [ ] **Validation Logic**: Implement proper data validation for profile updates

**Required User Schema Extensions:**
```typescript
interface User {
  // Existing fields from your current user model
  id: string;
  email?: string;
  // ... other existing fields
  
  // New Web3 fields to add
  smartAccountAddress?: string;
  walletType?: 'eoa' | 'smart_account';
  sessionKeys?: SessionKeyData[];
  web3Preferences?: {
    defaultNetwork: string;
    gasPreferences: GasPreferences;
  };
}
```

### 3. Web3 Infrastructure Migration
**Current Implementation:** `app/api/web3/` routes

**What to migrate:**
- [ ] **RPC Provider Configuration**: Set up your Alchemy or other RPC providers
- [ ] **Smart Account Factory**: Configure your smart account factory contracts
- [ ] **Paymaster Integration**: Set up gasless transaction sponsorship rules
- [ ] **Session Key Storage**: Implement secure session key storage (encrypted database)
- [ ] **Transaction Monitoring**: Set up transaction status tracking

**Environment Variables to Configure:**
```env
# Alchemy Configuration
ALCHEMY_API_KEY=your_alchemy_api_key
ALCHEMY_POLICY_ID=your_paymaster_policy_id
ALCHEMY_GAS_MANAGER_POLICY_ID=your_gas_manager_policy_id

# Smart Account Configuration
SMART_ACCOUNT_FACTORY_ADDRESS=0x...
ENTRY_POINT_ADDRESS=0x...
SESSION_KEY_MANAGER_ADDRESS=0x...

# Network Configuration
DEFAULT_NETWORK=arbitrum-sepolia
SUPPORTED_NETWORKS=ethereum,arbitrum,polygon,optimism,base

# Database Configuration
DATABASE_URL=your_database_connection_string
REDIS_URL=your_redis_connection_string

# JWT Configuration
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=24h
```

### 4. Database Schema Migration
**Tables to Create/Modify:**

```sql
-- Users table modifications
ALTER TABLE users ADD COLUMN smart_account_address VARCHAR(42);
ALTER TABLE users ADD COLUMN wallet_type VARCHAR(20) DEFAULT 'eoa';
ALTER TABLE users ADD COLUMN web3_preferences JSONB;

-- New tables for Web3 functionality
CREATE TABLE session_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  smart_account_address VARCHAR(42) NOT NULL,
  session_key_address VARCHAR(42) NOT NULL,
  permissions JSONB NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  smart_account_address VARCHAR(42) NOT NULL,
  transaction_hash VARCHAR(66),
  user_operation_hash VARCHAR(66),
  status VARCHAR(20) NOT NULL,
  transaction_type VARCHAR(50) NOT NULL,
  network VARCHAR(50) NOT NULL,
  gas_used BIGINT,
  gas_price BIGINT,
  value_wei VARCHAR(78),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE wallet_balances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  smart_account_address VARCHAR(42) NOT NULL,
  token_address VARCHAR(42),
  token_symbol VARCHAR(10),
  balance_wei VARCHAR(78) NOT NULL,
  balance_formatted DECIMAL(36,18),
  network VARCHAR(50) NOT NULL,
  last_updated TIMESTAMP DEFAULT NOW(),
  UNIQUE(smart_account_address, token_address, network)
);
```

### 5. Middleware and Security Migration
**What to implement:**
- [ ] **Rate Limiting**: Implement rate limiting for Web3 operations
- [ ] **Request Validation**: Add comprehensive input validation
- [ ] **Error Handling**: Implement standardized error responses
- [ ] **Logging**: Set up structured logging for Web3 operations
- [ ] **CORS Configuration**: Configure CORS for your frontend domain

**Middleware to Add:**
```typescript
// app/middleware.ts
import { NextRequest, NextResponse } from 'next/server';
import { verifyJWT } from '@/shared/utils/auth';

export async function middleware(request: NextRequest) {
  // Rate limiting
  // Authentication verification
  // Request logging
  // CORS handling
}

export const config = {
  matcher: ['/api/users/:path*', '/api/wallet/:path*', '/api/web3/:path*']
};
```

### 6. Testing Migration
**What to set up:**
- [ ] **Unit Tests**: Test individual API routes and utilities
- [ ] **Integration Tests**: Test Web3 operations end-to-end
- [ ] **Mock Services**: Set up mocks for blockchain interactions
- [ ] **Test Database**: Configure test database with Web3 schema

### 7. Monitoring and Observability
**What to implement:**
- [ ] **Health Checks**: Extend the health check endpoint with your services
- [ ] **Metrics Collection**: Track Web3 operation success rates
- [ ] **Error Tracking**: Set up error monitoring for Web3 failures
- [ ] **Performance Monitoring**: Monitor RPC call latencies

## Migration Steps

### Step 1: Environment Setup
1. Copy your existing environment variables
2. Add the new Web3-specific environment variables listed above
3. Update your database connection strings

### Step 2: Database Migration
1. Run the database schema migrations provided above
2. Migrate existing user data to include Web3 fields
3. Set up indexes for performance

### Step 3: Authentication Integration
1. Replace authentication placeholders with your existing logic
2. Test Web2 authentication flow
3. Implement and test Web3 signature verification
4. Set up Alchemy JWT verification

### Step 4: API Integration
1. Replace database mocks with actual implementations
2. Test each API endpoint individually
3. Implement proper error handling and validation
4. Set up logging and monitoring

### Step 5: Web3 Services Integration
1. Configure RPC providers and smart account factories
2. Set up paymaster policies for gasless transactions
3. Implement session key storage and management
4. Test Web3 operations on testnet

### Step 6: Testing and Validation
1. Run comprehensive tests on all migrated functionality
2. Test Web3 operations with real smart accounts
3. Validate authentication flows
4. Performance test under load

## Common Migration Issues and Solutions

### Issue 1: RPC Rate Limiting
**Solution:** Implement request queuing and retry logic in Web3 utilities

### Issue 2: Session Key Security
**Solution:** Encrypt session keys before database storage, implement proper key rotation

### Issue 3: Transaction Status Tracking
**Solution:** Implement background jobs to monitor transaction status and update database

### Issue 4: Gas Estimation Accuracy
**Solution:** Use multiple gas estimation methods and add safety margins

### Issue 5: Network Switching
**Solution:** Implement proper network validation and RPC endpoint management

## Post-Migration Checklist
- [ ] All API endpoints return expected responses
- [ ] Authentication works for all supported methods
- [ ] Web3 operations complete successfully on testnet
- [ ] Database operations are performant
- [ ] Error handling covers edge cases
- [ ] Logging provides adequate debugging information
- [ ] Security measures are in place and tested
- [ ] Documentation is updated with new endpoints

## Support and Resources
- **Shared Types**: Use types from `shared/types/web3.ts`
- **Utilities**: Leverage functions from `shared/utils/web3.ts`
- **Network Config**: Reference `shared/config/networks.ts` for network settings
- **Contract ABIs**: Use ABIs from `shared/contracts/abis.ts`

## Next Steps
After completing the backend migration:
1. Test all endpoints with Postman or similar tools
2. Verify Web3 operations on testnet
3. Proceed with frontend migration using the frontend migration prompt
4. Integrate frontend and backend for end-to-end testing
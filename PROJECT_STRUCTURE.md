# Unified Full-Stack Web3 Application Structure

## Project Overview
This document outlines the complete project structure for a unified full-stack Web3 application that integrates smart wallet functionality with business logic, eliminating the need for separate frontend/backend repositories.

## Root Directory Structure

```
my-smart-wallets-app/
├── README.md
├── package.json
├── next.config.mjs
├── tsconfig.json
├── tailwind.config.ts
├── .env.local
├── .env.example
├── .gitignore
├── docker-compose.yml
├── Dockerfile.frontend
├── Dockerfile.backend
│
├── app/                          # Next.js App Router (Frontend)
│   ├── layout.tsx
│   ├── page.tsx
│   ├── globals.css
│   ├── providers.tsx
│   ├── config.ts
│   │
│   ├── api/                      # Next.js API Routes (Backend)
│   │   ├── auth/
│   │   │   ├── login/route.ts
│   │   │   ├── logout/route.ts
│   │   │   ├── verify/route.ts
│   │   │   └── refresh/route.ts
│   │   ├── users/
│   │   │   ├── route.ts
│   │   │   ├── [id]/route.ts
│   │   │   └── profile/route.ts
│   │   ├── wallet/
│   │   │   ├── balance/route.ts
│   │   │   ├── transactions/route.ts
│   │   │   ├── nfts/route.ts
│   │   │   └── tokens/route.ts
│   │   ├── web3/
│   │   │   ├── gasless/route.ts
│   │   │   ├── session-keys/route.ts
│   │   │   └── contracts/route.ts
│   │   └── health/route.ts
│   │
│   ├── components/               # React Components
│   │   ├── ui/                   # Shadcn/ui components
│   │   ├── web3/                 # Web3-specific components
│   │   │   ├── login-card.tsx
│   │   │   ├── user-info-card.tsx
│   │   │   ├── wallet-connect.tsx
│   │   │   ├── gasless-transfer.tsx
│   │   │   ├── nft-gallery.tsx
│   │   │   ├── token-portfolio.tsx
│   │   │   ├── transaction-history.tsx
│   │   │   ├── session-keys.tsx
│   │   │   └── network-info.tsx
│   │   ├── business/             # Business logic components
│   │   │   ├── dashboard.tsx
│   │   │   ├── analytics.tsx
│   │   │   ├── settings.tsx
│   │   │   └── notifications.tsx
│   │   └── shared/               # Shared components
│   │       ├── header.tsx
│   │       ├── sidebar.tsx
│   │       ├── footer.tsx
│   │       └── loading.tsx
│   │
│   ├── hooks/                    # Custom React Hooks
│   │   ├── web3/                 # Web3-specific hooks
│   │   │   ├── useGaslessTransactions.tsx
│   │   │   ├── useTokenPortfolio.tsx
│   │   │   ├── useNFTPortfolio.tsx
│   │   │   ├── useSessionKeys.tsx
│   │   │   ├── useWalletAuth.tsx
│   │   │   └── useSmartContract.tsx
│   │   ├── api/                  # API interaction hooks
│   │   │   ├── useAuth.tsx
│   │   │   ├── useUsers.tsx
│   │   │   └── useData.tsx
│   │   └── shared/               # Shared hooks
│   │       ├── useLocalStorage.tsx
│   │       ├── useDebounce.tsx
│   │       └── useAsync.tsx
│   │
│   ├── lib/                      # Utility Libraries
│   │   ├── utils.ts
│   │   ├── validations.ts
│   │   ├── constants.ts
│   │   └── formatters.ts
│   │
│   └── types/                    # TypeScript Type Definitions
│       ├── web3.ts
│       ├── api.ts
│       ├── user.ts
│       └── global.ts
│
├── server/                       # Express.js Backend (Optional Standalone)
│   ├── index.ts
│   ├── app.ts
│   │
│   ├── routes/                   # Express Routes
│   │   ├── auth.ts
│   │   ├── users.ts
│   │   ├── wallet.ts
│   │   └── web3.ts
│   │
│   ├── middleware/               # Express Middleware
│   │   ├── auth.ts
│   │   ├── cors.ts
│   │   ├── validation.ts
│   │   └── error.ts
│   │
│   ├── services/                 # Business Logic Services
│   │   ├── auth.service.ts
│   │   ├── user.service.ts
│   │   ├── wallet.service.ts
│   │   └── web3.service.ts
│   │
│   ├── models/                   # Database Models
│   │   ├── user.model.ts
│   │   ├── wallet.model.ts
│   │   └── transaction.model.ts
│   │
│   └── utils/                    # Server Utilities
│       ├── database.ts
│       ├── logger.ts
│       └── crypto.ts
│
├── shared/                       # Shared Code (Frontend & Backend)
│   ├── types/                    # Shared TypeScript Types
│   │   ├── auth.ts
│   │   ├── user.ts
│   │   ├── wallet.ts
│   │   ├── web3.ts
│   │   └── api.ts
│   │
│   ├── utils/                    # Shared Utilities
│   │   ├── validation.ts
│   │   ├── formatting.ts
│   │   ├── constants.ts
│   │   └── crypto.ts
│   │
│   ├── contracts/                # Smart Contract ABIs & Addresses
│   │   ├── erc20.ts
│   │   ├── erc721.ts
│   │   └── custom-contracts.ts
│   │
│   └── config/                   # Shared Configuration
│       ├── chains.ts
│       ├── tokens.ts
│       └── networks.ts
│
├── database/                     # Database Configuration
│   ├── migrations/
│   ├── seeds/
│   ├── schema.sql
│   └── connection.ts
│
├── tests/                        # Test Files
│   ├── __mocks__/
│   ├── components/
│   ├── hooks/
│   ├── api/
│   ├── utils/
│   └── e2e/
│
├── docs/                         # Documentation
│   ├── API.md
│   ├── DEPLOYMENT.md
│   ├── DEVELOPMENT.md
│   └── ARCHITECTURE.md
│
├── scripts/                      # Build & Deployment Scripts
│   ├── build.sh
│   ├── deploy.sh
│   ├── migrate.sh
│   └── seed.sh
│
└── public/                       # Static Assets
    ├── icons/
    ├── images/
    └── favicon.ico
```

## Key Architecture Decisions

### 1. Unified Repository Structure
- **Single Repository**: All code (frontend, backend, shared) in one repository
- **Next.js API Routes**: Primary backend using Next.js API routes for simplicity
- **Optional Express Server**: Standalone Express server for complex backend needs
- **Shared Code**: Common types, utilities, and configurations shared between frontend and backend

### 2. Web3 Integration Strategy
- **Alchemy Account Kit**: Primary Web3 authentication and wallet management
- **Smart Wallet First**: Built around smart wallet functionality from the ground up
- **Gasless Transactions**: Integrated gasless transaction support throughout
- **Session Keys**: Advanced session management for better UX

### 3. Authentication Architecture
- **Hybrid Auth**: Support for both Web2 (JWT) and Web3 (wallet signature) authentication
- **Bring Your Own Auth**: Integration with existing authentication systems
- **Session Management**: Persistent sessions using cookies and local storage

### 4. State Management
- **React Query**: For server state management and caching
- **React Context**: For global application state
- **Local Storage**: For persistent client-side data

### 5. Database Strategy
- **PostgreSQL**: Primary database for user data and application state
- **Blockchain**: On-chain data for transactions and wallet state
- **Hybrid Approach**: Critical data on-chain, metadata and user preferences off-chain

## Development Workflow

### 1. Frontend Development
```bash
# Start Next.js development server
npm run dev

# Run frontend tests
npm run test:frontend

# Build frontend
npm run build:frontend
```

### 2. Backend Development
```bash
# Start Express server (if using standalone)
npm run dev:server

# Run backend tests
npm run test:backend

# Build backend
npm run build:backend
```

### 3. Full-Stack Development
```bash
# Start both frontend and backend
npm run dev:full

# Run all tests
npm run test

# Build entire application
npm run build
```

## Environment Configuration

### Development (.env.local)
```bash
# Next.js
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:3000/api

# Alchemy Account Kit
NEXT_PUBLIC_ALCHEMY_API_KEY=your_alchemy_api_key
NEXT_PUBLIC_ALCHEMY_POLICY_ID=your_policy_id
NEXT_PUBLIC_ALCHEMY_APP_ID=your_app_id

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/smartwallet_dev
REDIS_URL=redis://localhost:6379

# Authentication
JWT_SECRET=your_jwt_secret
NEXTAUTH_SECRET=your_nextauth_secret
NEXTAUTH_URL=http://localhost:3000

# External APIs
COINGECKO_API_KEY=your_coingecko_api_key
MORALIS_API_KEY=your_moralis_api_key
```

### Production (.env.production)
```bash
# Next.js
NEXT_PUBLIC_APP_URL=https://your-domain.com
NEXT_PUBLIC_API_URL=https://your-domain.com/api

# Alchemy Account Kit (Production)
NEXT_PUBLIC_ALCHEMY_API_KEY=your_prod_alchemy_api_key
NEXT_PUBLIC_ALCHEMY_POLICY_ID=your_prod_policy_id
NEXT_PUBLIC_ALCHEMY_APP_ID=your_prod_app_id

# Database (Production)
DATABASE_URL=postgresql://user:password@prod-db:5432/smartwallet_prod
REDIS_URL=redis://prod-redis:6379

# Authentication (Production)
JWT_SECRET=your_secure_jwt_secret
NEXTAUTH_SECRET=your_secure_nextauth_secret
NEXTAUTH_URL=https://your-domain.com
```

## Deployment Strategy

### 1. Development Deployment
- **Local Development**: Docker Compose for local development environment
- **Staging**: Vercel/Netlify for frontend, Railway/Heroku for backend
- **Testing**: Automated testing on pull requests

### 2. Production Deployment
- **Frontend**: Vercel (recommended) or AWS CloudFront
- **Backend**: AWS ECS, Google Cloud Run, or Railway
- **Database**: AWS RDS, Google Cloud SQL, or Supabase
- **Monitoring**: Sentry for error tracking, DataDog for performance

### 3. CI/CD Pipeline
- **GitHub Actions**: Automated testing, building, and deployment
- **Docker**: Containerized deployment for consistency
- **Environment Promotion**: Automated promotion from staging to production

## Security Considerations

### 1. Web3 Security
- **Private Key Management**: Never store private keys on the server
- **Smart Contract Audits**: Audit all custom smart contracts
- **Gas Limit Protection**: Implement gas limit protections
- **Transaction Validation**: Validate all transactions before submission

### 2. Traditional Security
- **Input Validation**: Validate all user inputs
- **SQL Injection Protection**: Use parameterized queries
- **XSS Protection**: Sanitize all user-generated content
- **CSRF Protection**: Implement CSRF tokens

### 3. Authentication Security
- **JWT Security**: Use secure JWT signing and validation
- **Session Management**: Implement secure session handling
- **Rate Limiting**: Implement rate limiting on all endpoints
- **HTTPS Only**: Enforce HTTPS in production

## Performance Optimization

### 1. Frontend Performance
- **Code Splitting**: Implement route-based code splitting
- **Image Optimization**: Use Next.js Image component
- **Bundle Analysis**: Regular bundle size analysis
- **Caching**: Implement proper caching strategies

### 2. Backend Performance
- **Database Indexing**: Proper database indexing
- **Query Optimization**: Optimize database queries
- **Caching**: Redis caching for frequently accessed data
- **Connection Pooling**: Database connection pooling

### 3. Web3 Performance
- **RPC Optimization**: Optimize blockchain RPC calls
- **Batch Requests**: Batch multiple blockchain requests
- **Local Caching**: Cache blockchain data locally
- **Lazy Loading**: Lazy load Web3 components

This structure provides a solid foundation for a unified full-stack Web3 application that integrates smart wallet functionality with traditional business logic while maintaining clean separation of concerns and scalability.
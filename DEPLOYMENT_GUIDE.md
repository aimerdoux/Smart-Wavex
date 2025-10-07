# Deployment Guide for Unified Web3 Smart Wallet Application

## Overview
This guide covers deploying your unified Web3 smart wallet application to various platforms including Vercel, Netlify, AWS, and self-hosted environments. The application is built with Next.js and includes both frontend and backend API routes.

## Table of Contents
1. [Pre-Deployment Checklist](#pre-deployment-checklist)
2. [Environment Configuration](#environment-configuration)
3. [Database Setup](#database-setup)
4. [Vercel Deployment](#vercel-deployment)
5. [Netlify Deployment](#netlify-deployment)
6. [AWS Deployment](#aws-deployment)
7. [Self-Hosted Deployment](#self-hosted-deployment)
8. [Docker Deployment](#docker-deployment)
9. [CI/CD Pipeline](#cicd-pipeline)
10. [Monitoring & Maintenance](#monitoring--maintenance)
11. [Troubleshooting](#troubleshooting)

## Pre-Deployment Checklist

### Code Preparation
- [ ] All environment variables are configured
- [ ] Database migrations are ready
- [ ] All tests are passing
- [ ] Code is optimized for production
- [ ] Security audit completed
- [ ] Performance testing completed

### Web3 Configuration
- [ ] Smart contract addresses are verified
- [ ] Alchemy API keys are configured for production
- [ ] Paymaster policies are set up
- [ ] Network configurations are correct
- [ ] Gas estimation is properly configured

### Security Checklist
- [ ] All secrets are stored securely
- [ ] CORS is properly configured
- [ ] Rate limiting is implemented
- [ ] Input validation is comprehensive
- [ ] Error handling doesn't expose sensitive data
- [ ] SSL/HTTPS is enforced

## Environment Configuration

### Development Environment
```bash
# Copy and configure local environment
cp .env.local.example .env.local
# Edit .env.local with your development values
```

### Staging Environment
```bash
# Copy and configure staging environment
cp .env.local.example .env.staging
# Edit .env.staging with staging values
```

### Production Environment
```bash
# Copy and configure production environment
cp .env.production.example .env.production
# Edit .env.production with production values
```

### Required Environment Variables
```env
# Essential variables for deployment
ALCHEMY_API_KEY=your_production_alchemy_key
DATABASE_URL=your_production_database_url
JWT_SECRET=your_strong_jwt_secret
NEXT_PUBLIC_APP_URL=https://your-domain.com
```

## Database Setup

### PostgreSQL Setup
1. **Create Production Database**
   ```sql
   CREATE DATABASE smart_wallet_app_prod;
   CREATE USER app_user WITH PASSWORD 'secure_password';
   GRANT ALL PRIVILEGES ON DATABASE smart_wallet_app_prod TO app_user;
   ```

2. **Run Migrations**
   ```bash
   # Install database migration tool
   npm install -g db-migrate
   
   # Run production migrations
   db-migrate up --env production
   ```

3. **Set up Connection Pooling**
   ```javascript
   // lib/db.js
   import { Pool } from 'pg';
   
   const pool = new Pool({
     connectionString: process.env.DATABASE_URL,
     ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
     max: 20,
     idleTimeoutMillis: 30000,
     connectionTimeoutMillis: 2000,
   });
   ```

### Redis Setup (Optional)
```bash
# For session storage and caching
# Configure Redis connection in production
REDIS_URL=rediss://your-redis-host:6380
REDIS_PASSWORD=your_redis_password
```

## Vercel Deployment

### 1. Install Vercel CLI
```bash
npm install -g vercel
```

### 2. Configure Vercel Project
```bash
# Initialize Vercel project
vercel

# Configure environment variables
vercel env add ALCHEMY_API_KEY
vercel env add DATABASE_URL
vercel env add JWT_SECRET
# Add all other required environment variables
```

### 3. Vercel Configuration File
Create `vercel.json`:
```json
{
  "version": 2,
  "builds": [
    {
      "src": "package.json",
      "use": "@vercel/next"
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "/api/$1"
    }
  ],
  "env": {
    "NODE_ENV": "production"
  },
  "functions": {
    "app/api/**/*.ts": {
      "maxDuration": 30
    }
  }
}
```

### 4. Deploy to Vercel
```bash
# Deploy to production
vercel --prod

# Set up custom domain
vercel domains add your-domain.com
```

### 5. Database Configuration for Vercel
```bash
# Add database URL to Vercel
vercel env add DATABASE_URL "postgresql://user:pass@host:5432/db?sslmode=require"

# For serverless, consider connection pooling
vercel env add DATABASE_POOL_MAX "5"
```

## Netlify Deployment

### 1. Install Netlify CLI
```bash
npm install -g netlify-cli
```

### 2. Build Configuration
Create `netlify.toml`:
```toml
[build]
  command = "npm run build"
  publish = ".next"

[build.environment]
  NODE_ENV = "production"
  NEXT_TELEMETRY_DISABLED = "1"

[[plugins]]
  package = "@netlify/plugin-nextjs"

[functions]
  node_bundler = "esbuild"

[[headers]]
  for = "/*"
  [headers.values]
    X-Frame-Options = "DENY"
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"
```

### 3. Deploy to Netlify
```bash
# Login to Netlify
netlify login

# Initialize site
netlify init

# Deploy
netlify deploy --prod
```

## AWS Deployment

### 1. AWS Amplify Deployment
```bash
# Install Amplify CLI
npm install -g @aws-amplify/cli

# Initialize Amplify
amplify init

# Add hosting
amplify add hosting

# Deploy
amplify publish
```

### 2. AWS EC2 Deployment
```bash
# Connect to EC2 instance
ssh -i your-key.pem ubuntu@your-ec2-instance

# Install Node.js and PM2
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
sudo npm install -g pm2

# Clone and setup application
git clone https://github.com/your-username/smart-wallet-app.git
cd smart-wallet-app
npm install
npm run build

# Start with PM2
pm2 start npm --name "smart-wallet-app" -- start
pm2 startup
pm2 save
```

### 3. AWS RDS for Database
```bash
# Create RDS PostgreSQL instance
aws rds create-db-instance \
  --db-instance-identifier smart-wallet-db \
  --db-instance-class db.t3.micro \
  --engine postgres \
  --master-username dbadmin \
  --master-user-password your-secure-password \
  --allocated-storage 20
```

## Self-Hosted Deployment

### 1. Server Requirements
- Ubuntu 20.04+ or CentOS 8+
- Node.js 18+
- PostgreSQL 13+
- Redis 6+ (optional)
- Nginx (reverse proxy)
- SSL certificate

### 2. Server Setup
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PostgreSQL
sudo apt install postgresql postgresql-contrib

# Install Redis
sudo apt install redis-server

# Install Nginx
sudo apt install nginx

# Install PM2
sudo npm install -g pm2
```

### 3. Application Deployment
```bash
# Clone repository
git clone https://github.com/your-username/smart-wallet-app.git
cd smart-wallet-app

# Install dependencies
npm install

# Build application
npm run build

# Start with PM2
pm2 start ecosystem.config.js
pm2 startup
pm2 save
```

### 4. Nginx Configuration
Create `/etc/nginx/sites-available/smart-wallet-app`:
```nginx
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com www.your-domain.com;

    ssl_certificate /path/to/your/certificate.crt;
    ssl_certificate_key /path/to/your/private.key;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Docker Deployment

### 1. Dockerfile
Create `Dockerfile`:
```dockerfile
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED 1

RUN npm run build

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production
ENV NEXT_TELEMETRY_DISABLED 1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT 3000

CMD ["node", "server.js"]
```

### 2. Docker Compose
Create `docker-compose.yml`:
```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=postgresql://postgres:password@db:5432/smart_wallet_app
      - REDIS_URL=redis://redis:6379
    depends_on:
      - db
      - redis

  db:
    image: postgres:15
    environment:
      POSTGRES_DB: smart_wallet_app
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

volumes:
  postgres_data:
```

### 3. Deploy with Docker
```bash
# Build and run
docker-compose up -d

# View logs
docker-compose logs -f app

# Scale application
docker-compose up -d --scale app=3
```

## CI/CD Pipeline

### GitHub Actions
Create `.github/workflows/deploy.yml`:
```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run test
      - run: npm run build

  deploy:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run build
      - uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.ORG_ID }}
          vercel-project-id: ${{ secrets.PROJECT_ID }}
          vercel-args: '--prod'
```

## Monitoring & Maintenance

### 1. Health Checks
```javascript
// app/api/health/route.ts - Already implemented
// Monitor at: https://your-domain.com/api/health
```

### 2. Error Monitoring
```bash
# Configure Sentry
npm install @sentry/nextjs

# Add to next.config.js
const { withSentryConfig } = require('@sentry/nextjs');
```

### 3. Performance Monitoring
```javascript
// Add to app/layout.tsx
import { Analytics } from '@vercel/analytics/react';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
```

### 4. Database Monitoring
```sql
-- Monitor database performance
SELECT * FROM pg_stat_activity;
SELECT * FROM pg_stat_database;
```

## Troubleshooting

### Common Issues

#### 1. Environment Variables Not Loading
```bash
# Check if variables are set
echo $ALCHEMY_API_KEY

# Verify in application
console.log('Alchemy Key:', process.env.ALCHEMY_API_KEY);
```

#### 2. Database Connection Issues
```javascript
// Test database connection
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('Database connection error:', err);
  } else {
    console.log('Database connected:', res.rows[0]);
  }
});
```

#### 3. Web3 RPC Issues
```javascript
// Test RPC connection
import { createPublicClient, http } from 'viem';
import { arbitrum } from 'viem/chains';

const client = createPublicClient({
  chain: arbitrum,
  transport: http(process.env.ARBITRUM_RPC_URL),
});

const blockNumber = await client.getBlockNumber();
console.log('Current block:', blockNumber);
```

#### 4. Memory Issues
```bash
# Increase Node.js memory limit
NODE_OPTIONS="--max-old-space-size=4096" npm start

# Monitor memory usage
pm2 monit
```

### Performance Optimization

#### 1. Database Optimization
```sql
-- Add indexes for common queries
CREATE INDEX idx_users_smart_account ON users(smart_account_address);
CREATE INDEX idx_transactions_user_id ON transactions(user_id);
CREATE INDEX idx_session_keys_user_id ON session_keys(user_id);
```

#### 2. Caching Strategy
```javascript
// Implement Redis caching
import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL);

// Cache wallet balances
const cacheKey = `balance:${address}:${network}`;
const cachedBalance = await redis.get(cacheKey);

if (cachedBalance) {
  return JSON.parse(cachedBalance);
}

// Fetch and cache
const balance = await fetchBalance(address, network);
await redis.setex(cacheKey, 300, JSON.stringify(balance)); // 5 minutes
```

#### 3. CDN Configuration
```javascript
// next.config.js
module.exports = {
  images: {
    domains: ['your-cdn-domain.com'],
  },
  assetPrefix: process.env.NODE_ENV === 'production' ? 'https://cdn.your-domain.com' : '',
};
```

## Security Considerations

### 1. API Security
- Implement rate limiting
- Use CORS properly
- Validate all inputs
- Sanitize outputs
- Use HTTPS everywhere

### 2. Database Security
- Use connection pooling
- Implement query timeouts
- Use parameterized queries
- Regular security updates

### 3. Web3 Security
- Validate smart contract addresses
- Implement proper gas estimation
- Use secure RPC endpoints
- Monitor for suspicious transactions

## Backup Strategy

### 1. Database Backups
```bash
# Daily database backup
pg_dump $DATABASE_URL > backup_$(date +%Y%m%d).sql

# Automated backup script
#!/bin/bash
BACKUP_DIR="/backups"
DATE=$(date +%Y%m%d_%H%M%S)
pg_dump $DATABASE_URL | gzip > $BACKUP_DIR/backup_$DATE.sql.gz

# Keep only last 30 days
find $BACKUP_DIR -name "backup_*.sql.gz" -mtime +30 -delete
```

### 2. File Backups
```bash
# Backup uploaded files
rsync -av /app/uploads/ /backups/uploads/

# S3 backup
aws s3 sync /app/uploads/ s3://your-backup-bucket/uploads/
```

## Scaling Considerations

### 1. Horizontal Scaling
- Use load balancers
- Implement session storage (Redis)
- Use CDN for static assets
- Consider microservices architecture

### 2. Database Scaling
- Implement read replicas
- Use connection pooling
- Consider database sharding
- Monitor query performance

### 3. Caching Strategy
- Implement Redis for session storage
- Use CDN for static assets
- Cache API responses
- Implement browser caching

This deployment guide provides comprehensive instructions for deploying your unified Web3 smart wallet application across various platforms and environments. Choose the deployment method that best fits your needs and infrastructure requirements.
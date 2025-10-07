# Frontend Migration Prompt for Unified Web3 Smart Wallet Application

## Overview
This prompt will guide you through migrating your existing frontend components to the unified full-stack Web3 smart wallet application. The new architecture organizes components by domain (Web3, business logic, shared), integrates with the unified backend API, and provides a cohesive user experience.

## Current Project Structure
Your unified project now has the following frontend structure:
```
app/
├── components/
│   ├── web3/                   # Web3-specific components (move existing here)
│   ├── business/               # Business logic components
│   └── shared/                 # Reusable UI components
├── hooks/
│   ├── web3/                   # Web3-specific hooks (move existing here)
│   ├── api/                    # API integration hooks
│   └── shared/                 # General utility hooks
├── types/                      # Frontend-specific types
└── (pages)/                    # Next.js app router pages

shared/                         # Shared between frontend and backend
├── types/web3.ts               # Common Web3 TypeScript interfaces
├── utils/web3.ts               # Web3 utility functions
├── config/networks.ts          # Network configurations
└── contracts/abis.ts           # Contract ABIs
```

## Existing Components to Migrate
Based on your current demo, these components need to be organized:

### Web3 Components (move to `app/components/web3/`)
- `user-info-card.tsx` → `app/components/web3/UserInfoCard.tsx`
- Any wallet connection components
- Smart account management components
- Transaction status components

### Web3 Hooks (move to `app/hooks/web3/`)
- `useGaslessTransactions.tsx` → `app/hooks/web3/useGaslessTransactions.ts`
- `useSessionKeys.tsx` → `app/hooks/web3/useSessionKeys.ts`
- `useAlchemySwap.tsx` → `app/hooks/web3/useAlchemySwap.ts`
- `useMintNFT.tsx` → `app/hooks/web3/useMintNFT.ts`
- `useNFTPortfolio.tsx` → `app/hooks/web3/useNFTPortfolio.ts`
- `useOnRamp.tsx` → `app/hooks/web3/useOnRamp.ts`
- `useReadNFTData.tsx` → `app/hooks/web3/useReadNFTData.ts`
- `useTokenPortfolio.tsx` → `app/hooks/web3/useTokenPortfolio.ts`
- `useTransactionHistory.tsx` → `app/hooks/web3/useTransactionHistory.ts`

## Migration Checklist

### 1. Component Organization Migration
**What to migrate:**
- [ ] **Move Web3 Components**: Relocate existing Web3 components to `app/components/web3/`
- [ ] **Update Import Paths**: Fix all import statements after moving components
- [ ] **Standardize Naming**: Use PascalCase for component files
- [ ] **Add Component Types**: Ensure all components have proper TypeScript interfaces
- [ ] **Update Exports**: Create index files for clean imports

**Component Structure Example:**
```typescript
// app/components/web3/UserInfoCard.tsx
import { useUser } from '@/hooks/web3/useUser';
import { useSmartAccountClient } from '@/hooks/web3/useSmartAccountClient';
import { formatAddress } from '@/shared/utils/web3';
import type { UserProfile } from '@/shared/types/web3';

interface UserInfoCardProps {
  className?: string;
  showCopyButton?: boolean;
}

export function UserInfoCard({ className, showCopyButton = true }: UserInfoCardProps) {
  // Component implementation
}

export default UserInfoCard;
```

### 2. Hook Migration and Enhancement
**Current Hooks to Enhance:**

#### `useGaslessTransactions` Enhancement
```typescript
// app/hooks/web3/useGaslessTransactions.ts
import { useCallback } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import type { GaslessTransferParams, GaslessTransactionResult } from '@/shared/types/web3';

export function useGaslessTransactions() {
  // Integrate with backend API: /api/web3/gasless
  const executeGaslessTransfer = useMutation({
    mutationFn: async (params: GaslessTransferParams): Promise<GaslessTransactionResult> => {
      const response = await fetch('/api/web3/gasless', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      return response.json();
    },
  });

  return {
    executeGaslessTransfer: executeGaslessTransfer.mutate,
    isLoading: executeGaslessTransfer.isPending,
    error: executeGaslessTransfer.error,
    data: executeGaslessTransfer.data,
  };
}
```

#### `useSessionKeys` Enhancement
```typescript
// app/hooks/web3/useSessionKeys.ts
import { useMutation, useQuery } from '@tanstack/react-query';
import type { CreateSessionParams, SessionKeyData } from '@/shared/types/web3';

export function useSessionKeys(smartAccountAddress?: string) {
  // Integrate with backend API: /api/web3/session-keys
  const createSession = useMutation({
    mutationFn: async (params: CreateSessionParams) => {
      const response = await fetch('/api/web3/session-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      return response.json();
    },
  });

  const { data: sessionKeys } = useQuery({
    queryKey: ['sessionKeys', smartAccountAddress],
    queryFn: async () => {
      if (!smartAccountAddress) return [];
      const response = await fetch(`/api/web3/session-keys?address=${smartAccountAddress}`);
      return response.json();
    },
    enabled: !!smartAccountAddress,
  });

  return {
    createSession: createSession.mutate,
    sessionKeys,
    isCreating: createSession.isPending,
    error: createSession.error,
  };
}
```

### 3. New API Integration Hooks
**Create these new hooks in `app/hooks/api/`:**

#### Authentication Hook
```typescript
// app/hooks/api/useAuth.ts
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { LoginRequest, AuthResponse, UserProfile } from '@/shared/types/web3';

export function useAuth() {
  const queryClient = useQueryClient();

  const login = useMutation({
    mutationFn: async (params: LoginRequest): Promise<AuthResponse> => {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },
  });

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: async (): Promise<UserProfile | null> => {
      const response = await fetch('/api/auth/verify');
      if (!response.ok) return null;
      return response.json();
    },
  });

  const logout = useCallback(() => {
    queryClient.setQueryData(['user'], null);
    // Clear cookies or local storage
  }, [queryClient]);

  return {
    login: login.mutate,
    logout,
    user,
    isLoading: login.isPending,
    error: login.error,
    isAuthenticated: !!user,
  };
}
```

#### Wallet Balance Hook
```typescript
// app/hooks/api/useWalletBalance.ts
import { useQuery } from '@tanstack/react-query';
import type { WalletBalance } from '@/shared/types/web3';

export function useWalletBalance(address?: string, network?: string) {
  return useQuery({
    queryKey: ['walletBalance', address, network],
    queryFn: async (): Promise<WalletBalance[]> => {
      const response = await fetch('/api/wallet/balance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address, network }),
      });
      return response.json();
    },
    enabled: !!address,
    refetchInterval: 30000, // Refetch every 30 seconds
  });
}
```

### 4. State Management Migration
**What to implement:**
- [ ] **React Query Setup**: Configure React Query for API state management
- [ ] **Context Providers**: Set up Web3 and authentication contexts
- [ ] **Local Storage**: Implement persistent state for user preferences
- [ ] **Error Boundaries**: Add error boundaries for Web3 operations

**Context Setup:**
```typescript
// app/providers/Web3Provider.tsx
'use client';
import { createContext, useContext, ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WagmiProvider } from 'wagmi';
import { config } from '@/lib/wagmi';

const queryClient = new QueryClient();

interface Web3ContextType {
  // Web3 context values
}

const Web3Context = createContext<Web3ContextType | undefined>(undefined);

export function Web3Provider({ children }: { children: ReactNode }) {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <Web3Context.Provider value={{}}>
          {children}
        </Web3Context.Provider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}

export function useWeb3() {
  const context = useContext(Web3Context);
  if (!context) {
    throw new Error('useWeb3 must be used within Web3Provider');
  }
  return context;
}
```

### 5. UI Component Migration
**Create shared UI components in `app/components/shared/`:**

#### Button Component
```typescript
// app/components/shared/Button.tsx
import { ButtonHTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/utils';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', isLoading, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center rounded-md font-medium transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
          'disabled:pointer-events-none disabled:opacity-50',
          {
            'bg-primary text-primary-foreground hover:bg-primary/90': variant === 'primary',
            'bg-secondary text-secondary-foreground hover:bg-secondary/80': variant === 'secondary',
            'border border-input bg-background hover:bg-accent': variant === 'outline',
            'hover:bg-accent hover:text-accent-foreground': variant === 'ghost',
          },
          {
            'h-8 px-3 text-sm': size === 'sm',
            'h-10 px-4': size === 'md',
            'h-12 px-6 text-lg': size === 'lg',
          },
          className
        )}
        disabled={isLoading}
        {...props}
      >
        {isLoading && <span className="mr-2 h-4 w-4 animate-spin">⏳</span>}
        {children}
      </button>
    );
  }
);
```

#### Card Component
```typescript
// app/components/shared/Card.tsx
import { HTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/utils';

export const Card = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'rounded-lg border bg-card text-card-foreground shadow-sm',
        className
      )}
      {...props}
    />
  )
);

export const CardHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn('flex flex-col space-y-1.5 p-6', className)}
      {...props}
    />
  )
);

export const CardContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('p-6 pt-0', className)} {...props} />
  )
);
```

### 6. Page Migration
**Update your pages to use the new structure:**

```typescript
// app/dashboard/page.tsx
import { UserInfoCard } from '@/components/web3/UserInfoCard';
import { WalletBalance } from '@/components/web3/WalletBalance';
import { TransactionHistory } from '@/components/web3/TransactionHistory';
import { Card, CardContent, CardHeader } from '@/components/shared/Card';

export default function DashboardPage() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">Smart Wallet Dashboard</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <h2 className="text-xl font-semibold">Account Info</h2>
          </CardHeader>
          <CardContent>
            <UserInfoCard />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-xl font-semibold">Wallet Balance</h2>
          </CardHeader>
          <CardContent>
            <WalletBalance />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-xl font-semibold">Recent Transactions</h2>
          </CardHeader>
          <CardContent>
            <TransactionHistory />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
```

### 7. Styling and Theme Migration
**What to set up:**
- [ ] **Tailwind Configuration**: Extend Tailwind with custom colors and utilities
- [ ] **CSS Variables**: Set up CSS custom properties for theming
- [ ] **Dark Mode**: Implement dark mode support
- [ ] **Component Variants**: Create consistent component styling

**Tailwind Config:**
```javascript
// tailwind.config.js
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        // Add more custom colors
      },
    },
  },
  plugins: [],
};
```

### 8. Error Handling and Loading States
**What to implement:**
- [ ] **Error Boundaries**: Catch and display Web3 errors gracefully
- [ ] **Loading Skeletons**: Show loading states for async operations
- [ ] **Toast Notifications**: Display success/error messages
- [ ] **Retry Logic**: Allow users to retry failed operations

**Error Boundary Example:**
```typescript
// app/components/shared/ErrorBoundary.tsx
'use client';
import { Component, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="p-6 text-center">
          <h2 className="text-xl font-semibold text-red-600">Something went wrong</h2>
          <p className="mt-2 text-gray-600">{this.state.error?.message}</p>
          <button
            onClick={() => this.setState({ hasError: false })}
            className="mt-4 px-4 py-2 bg-primary text-white rounded"
          >
            Try again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
```

### 9. Testing Migration
**What to set up:**
- [ ] **Component Tests**: Test React components with React Testing Library
- [ ] **Hook Tests**: Test custom hooks with proper mocking
- [ ] **Integration Tests**: Test Web3 flows end-to-end
- [ ] **Visual Tests**: Set up Storybook for component documentation

### 10. Performance Optimization
**What to implement:**
- [ ] **Code Splitting**: Lazy load Web3 components
- [ ] **Memoization**: Optimize expensive calculations
- [ ] **Virtual Scrolling**: For large lists (transactions, NFTs)
- [ ] **Image Optimization**: Optimize NFT and token images

## Migration Steps

### Step 1: File Organization
1. Move existing Web3 components to `app/components/web3/`
2. Move existing Web3 hooks to `app/hooks/web3/`
3. Update all import paths
4. Create index files for clean imports

### Step 2: Hook Enhancement
1. Update existing hooks to use the new backend APIs
2. Add React Query for state management
3. Implement proper error handling
4. Add loading states

### Step 3: Component Updates
1. Update components to use new hook interfaces
2. Add proper TypeScript types
3. Implement consistent styling
4. Add error boundaries

### Step 4: State Management
1. Set up React Query
2. Create context providers
3. Implement persistent state
4. Add global error handling

### Step 5: UI Enhancement
1. Create shared UI components
2. Implement consistent theming
3. Add dark mode support
4. Optimize for mobile

### Step 6: Testing
1. Write component tests
2. Test hook functionality
3. Add integration tests
4. Set up visual regression tests

## Common Migration Issues and Solutions

### Issue 1: Import Path Conflicts
**Solution:** Use absolute imports with TypeScript path mapping

### Issue 2: Hook Dependencies
**Solution:** Carefully manage hook dependencies and use React Query for caching

### Issue 3: State Synchronization
**Solution:** Use React Query for server state and Context for client state

### Issue 4: Performance Issues
**Solution:** Implement proper memoization and code splitting

### Issue 5: Type Conflicts
**Solution:** Use shared types from `shared/types/web3.ts`

## Post-Migration Checklist
- [ ] All components render without errors
- [ ] Web3 operations work correctly
- [ ] Authentication flows are functional
- [ ] API integration is working
- [ ] Error handling is comprehensive
- [ ] Loading states are implemented
- [ ] Mobile responsiveness is maintained
- [ ] Performance is optimized
- [ ] Tests are passing
- [ ] Documentation is updated

## Support and Resources
- **Shared Types**: Use types from `shared/types/web3.ts`
- **Utilities**: Leverage functions from `shared/utils/web3.ts`
- **Network Config**: Reference `shared/config/networks.ts`
- **Contract ABIs**: Use ABIs from `shared/contracts/abis.ts`

## Next Steps
After completing the frontend migration:
1. Test all components in isolation
2. Test Web3 flows end-to-end
3. Integrate with the migrated backend
4. Perform comprehensive testing
5. Deploy to staging environment
6. Conduct user acceptance testing
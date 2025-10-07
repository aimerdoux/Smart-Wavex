# Smart Wallets Dashboard (Next.js)

A comprehensive **smart wallet dashboard** built with [Alchemy Account Kit](https://www.alchemy.com/docs/wallets) featuring advanced DeFi capabilities and user-friendly interfaces.

## ✨ Features

### 🔐 Authentication & Account Management
- Email, passkey & social login using pre‑built UI components
- Flexible, secure, and cheap smart accounts
- Session keys for enhanced security and user experience
- Server‑side rendering ready – session persisted with cookies

### 💸 Transaction Capabilities
- **Gasless transactions** powered by ERC-4337 Account Abstraction
- **Token transfers** with automatic gas sponsorship detection
- **Transaction history** with detailed filtering and analytics
- **Real-time transaction tracking** with status updates

### 🎨 NFT Features
- **One‑click NFT mint** on Arbitrum Sepolia (no ETH required)
- **NFT gallery** with metadata display and collection management
- **NFT portfolio tracking** with real-time value updates

### 💰 DeFi Integration
- **Token portfolio** with real-time balance tracking
- **Token swapping** interface (coming soon)
- **On-ramp integration** for easy fiat-to-crypto conversion
- **Multi-token support** with automatic token discovery

### 🌐 Network & Infrastructure
- **Network information display** with real-time chain data
- **Multi-network support** with automatic endpoint detection
- **Gas optimization** with intelligent fee estimation
- **Error handling** with user-friendly messages

### 🎨 User Experience
- **Modern UI** with TailwindCSS + shadcn/ui components
- **Responsive design** optimized for all devices
- **Dark/light theme support** (coming soon)
- **Real-time updates** with React Query
- **TypeScript** for enhanced developer experience

![Smart Wallet Quickstart](https://github.com/user-attachments/assets/2903fb78-e632-4aaa-befd-5775c60e1ca2)

## 📍 Network & Demo Contract

This quickstart is configured to run on **Arbitrum Sepolia** testnet. A free demo NFT contract has been deployed specifically for this quickstart, allowing you to mint NFTs without any setup or deployment steps. The contract is pre-configured and ready to use out of the box.

## 🚀 Quick start

### Scaffold a new app

```bash
npm create next-app smart-wallets-quickstart -- --example https://github.com/alchemyplatform/smart-wallets-quickstart
cd smart-wallets-quickstart
```

### 🔧 Configure

Get your pre-configured API key and policy ID from the [Smart Wallets dashboard](https://dashboard.alchemy.com/services/smart-wallets/configuration) by viewing one of your configurations. You will get a default app, configuration, and sponsorship policy created for you to quickly start testing.

Once you have your keys, add them to your `.env.local ` file.

```bash
cp .env.example .env.local      # create if missing
# add NEXT_PUBLIC_ALCHEMY_API_KEY=...
# add NEXT_PUBLIC_ALCHEMY_POLICY_ID=...
```

| Variable                        | Purpose                                                                                                     |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_ALCHEMY_API_KEY`   | API key for your Alchemy [app](https://dashboard.alchemy.com/services/smart-wallets/configuration)          |
| `NEXT_PUBLIC_ALCHEMY_POLICY_ID` | Gas Manager policy ID for [sponsorship](https://dashboard.alchemy.com/services/smart-wallets/configuration) |

If instead you want to set up your own configurations from scratch you should:

1. Create a new Alchemy [app](https://dashboard.alchemy.com/apps)
2. Set up a new Smart Wallet [configruation](https://dashboard.alchemy.com/services/smart-wallets/configuration) for your app to specify login methods
3. Create a gas sponsorship [policy](https://dashboard.alchemy.com/services/gas-manager/configuration) for your app

Note: for production, you should [protect](https://www.alchemy.com/docs/wallets/resources/faqs#how-should-i-protect-my-api-key-and-policy-id-in-the-frontend) your API key and policy ID behind a server rather than exposing client side.

### Run your app!

```bash
npm run dev
```

Open [http://localhost:3001](http://localhost:3001), first **Login**, then explore the comprehensive dashboard features including token transfers, NFT management, and transaction history.

Congrats! You've created a new smart wallet and sent your first sponsored transaction!

See what else you can do with [smart wallets](https://www.alchemy.com/docs/wallets/react/overview).

## 🗂 Project layout

```
app/
├── components/          # React components
│   ├── GaslessTransfer.tsx    # Gasless token transfer interface
│   ├── NFTGallery.tsx         # NFT collection display
│   ├── OnRamp.tsx             # Fiat-to-crypto on-ramp
│   ├── SessionKeys.tsx        # Session key management
│   ├── TokenPortfolio.tsx     # Token balance display
│   ├── TradingInterface.tsx   # Token swap interface
│   ├── TransactionHistory.tsx # Transaction history & analytics
│   ├── header.tsx             # App header with navigation
│   ├── network-info.tsx       # Network information display
│   ├── user-info-card.tsx     # User account information
│   └── ...                    # Other UI components
├── hooks/               # Custom React hooks
│   ├── useAlchemySwap.tsx     # Token swapping logic
│   ├── useGaslessTransactions.tsx # Gasless transaction handling
│   ├── useMintNFT.tsx         # NFT minting functionality
│   ├── useNFTPortfolio.tsx    # NFT portfolio management
│   ├── useOnRamp.tsx          # On-ramp integration
│   ├── useSessionKeys.tsx     # Session key management
│   ├── useTokenPortfolio.tsx  # Token portfolio tracking
│   └── useTransactionHistory.tsx # Transaction history fetching
├── globals.css          # Global styles
├── layout.tsx           # Root layout component
├── page.tsx             # Main dashboard page
└── providers.tsx        # Context providers

components/ui/           # shadcn/ui primitives
lib/                     # Constants & utility functions
config.ts                # Account Kit + Gas Sponsorship setup
tsconfig.json            # TypeScript configuration
tailwind.config.ts       # Tailwind CSS configuration
```

## 🏗️ How it works

### Core Architecture
1. **Configuration**: `config.ts` initializes Account Kit with your API key, Arbitrum Sepolia chain, and Gas Sponsorship policy
2. **Providers**: `Providers` wraps the app with `AlchemyAccountProvider` & React Query for state management
3. **Authentication**: `LoginCard` opens the authentication modal using `useAuthModal` hook
4. **Smart Wallet**: After login, `useSmartAccountClient` exposes the smart wallet for transactions

### Key Features Implementation
- **Gasless Transfers**: `GaslessTransfer` component uses `useGaslessTransactions` hook to send tokens without gas fees
- **NFT Management**: `NFTGallery` displays user's NFT collection using `useNFTPortfolio` hook
- **Token Portfolio**: `TokenPortfolio` shows real-time token balances via `useTokenPortfolio` hook
- **Transaction History**: `TransactionHistory` provides detailed transaction analytics with filtering
- **Session Keys**: `SessionKeys` component manages session-based authentication for enhanced UX
- **Network Info**: `NetworkInfo` displays real-time network status and chain information
- **On-Ramp**: `OnRamp` component integrates fiat-to-crypto conversion capabilities

### Transaction Flow
1. User initiates transaction through any interface (transfer, mint, swap)
2. Smart wallet checks for gas sponsorship eligibility
3. Transaction is submitted via `useSendUserOperation` with automatic gas optimization
4. Real-time status updates are provided through the transaction history system
5. All transactions are tracked and displayed in the comprehensive dashboard

## 📚 Docs & resources

- React Quickstart → [https://www.alchemy.com/docs/wallets/react/quickstart](https://www.alchemy.com/docs/wallets/react/quickstart)
- Gas Manager quickstart → [https://www.alchemy.com/docs/wallets/infra/quickstart](https://www.alchemy.com/docs/wallets/infra/quickstart)

## 🖥 Scripts

```bash
npm run dev     # start development server
npm run build   # production build
npm run start   # run production build
npm run lint    # lint code
```

## 🛂 License

MIT

"use client";

import { useState } from "react";
import { useSignerStatus } from "@account-kit/react";
import UserInfoCard from "./components/web3/user-info-card";
import NftMintCard from "./components/web3/nft-mint-card";
import LoginCard from "./components/web3/login-card";
import Header from "./components/web3/header";
import LearnMore from "./components/web3/learn-more";
import { TokenPortfolio } from "./components/web3/TokenPortfolio";
import { NFTGallery } from "./components/web3/NFTGallery";
import { TransactionHistory } from "./components/web3/TransactionHistory";
import { TradingInterface } from "./components/web3/TradingInterface";
import { OnRamp } from "./components/web3/OnRamp";
import { GaslessTransfer } from "./components/web3/GaslessTransfer";
import { SessionKeys } from "./components/web3/SessionKeys";
import { NetworkInfo } from "./components/web3/network-info";

type TabType = "overview" | "portfolio" | "nfts" | "transactions" | "trading" | "onramp" | "gasless" | "sessions" | "mint";

export default function Home() {
  const signerStatus = useSignerStatus();
  const [activeTab, setActiveTab] = useState<TabType>("overview");

  const tabs = [
    { id: "overview" as TabType, label: "Overview", icon: "🏠" },
    { id: "portfolio" as TabType, label: "Portfolio", icon: "💰" },
    { id: "nfts" as TabType, label: "NFTs", icon: "🖼️" },
    { id: "transactions" as TabType, label: "Transactions", icon: "📊" },
    { id: "trading" as TabType, label: "Trading", icon: "🔄" },
    { id: "onramp" as TabType, label: "Buy Crypto", icon: "💳" },
    { id: "gasless" as TabType, label: "Gasless Send", icon: "⚡" },
    { id: "sessions" as TabType, label: "Session Keys", icon: "🔐" },
    { id: "mint" as TabType, label: "Mint NFT", icon: "✨" },
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case "overview":
        return (
          <div className="grid gap-8 md:grid-cols-[1fr_2fr]">
            <div className="flex flex-col gap-8">
              <UserInfoCard />
              <NetworkInfo variant="detailed" />
              <LearnMore />
            </div>
            <div className="space-y-6">
              <TokenPortfolio />
            </div>
          </div>
        );
      case "portfolio":
        return <TokenPortfolio />;
      case "nfts":
        return <NFTGallery />;
      case "transactions":
        return <TransactionHistory />;
      case "trading":
        return <TradingInterface />;
      case "onramp":
        return (
          <div className="max-w-2xl mx-auto">
            <OnRamp />
          </div>
        );
      case "gasless":
        return (
          <div className="max-w-2xl mx-auto">
            <GaslessTransfer />
          </div>
        );
      case "sessions":
        return (
          <div className="max-w-2xl mx-auto">
            <SessionKeys />
          </div>
        );
      case "mint":
        return (
          <div className="max-w-2xl mx-auto">
            <NftMintCard />
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30">
      <Header />
      <div className="bg-bg-main bg-cover bg-center bg-no-repeat min-h-[calc(100vh-4rem)]">
        <main className="container mx-auto px-4 py-8">
          {signerStatus.isConnected ? (
            <div className="space-y-6">
              {/* Tab Navigation */}
              <div className="bg-white rounded-lg shadow-md p-2">
                <div className="flex flex-wrap gap-2">
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center space-x-2 px-4 py-2 rounded-md transition-colors ${
                        activeTab === tab.id
                          ? "bg-blue-600 text-white"
                          : "text-gray-600 hover:bg-gray-100"
                      }`}
                    >
                      <span>{tab.icon}</span>
                      <span className="font-medium">{tab.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Tab Content */}
              <div className="min-h-[600px]">
                {renderTabContent()}
              </div>
            </div>
          ) : (
            <div className="flex justify-center items-center h-[calc(100vh-8rem)]">
              <LoginCard />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

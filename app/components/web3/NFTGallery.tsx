"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useNFTPortfolio } from "../../hooks/web3/useNFTPortfolio";
import { useSendUserOperation, useSmartAccountClient } from "@account-kit/react";
import { encodeFunctionData, type Address } from "viem";

interface NFTDetailModalProps {
  nft: any;
  isOpen: boolean;
  onClose: () => void;
}

const NFTDetailModal: React.FC<NFTDetailModalProps> = ({ nft, isOpen, onClose }) => {
  const [recipient, setRecipient] = useState("");
  const [isTransferring, setIsTransferring] = useState(false);
  const [showTransferForm, setShowTransferForm] = useState(false);
  const { client } = useSmartAccountClient({});
  const { sendUserOperation } = useSendUserOperation({ client });

  const handleTransfer = async () => {
    if (!recipient || !nft) return;

    setIsTransferring(true);
    try {
      let transferData;
      
      if (nft.contract.tokenType === "ERC721") {
        // ERC721 transfer
        transferData = encodeFunctionData({
          abi: [
            {
              name: "transferFrom",
              type: "function",
              inputs: [
                { name: "from", type: "address" },
                { name: "to", type: "address" },
                { name: "tokenId", type: "uint256" },
              ],
              outputs: [],
            },
          ],
          functionName: "transferFrom",
          args: [nft.address as Address, recipient as Address, BigInt(nft.tokenId)],
        });
      } else {
        // ERC1155 transfer (assuming amount of 1)
        transferData = encodeFunctionData({
          abi: [
            {
              name: "safeTransferFrom",
              type: "function",
              inputs: [
                { name: "from", type: "address" },
                { name: "to", type: "address" },
                { name: "id", type: "uint256" },
                { name: "amount", type: "uint256" },
                { name: "data", type: "bytes" },
              ],
              outputs: [],
            },
          ],
          functionName: "safeTransferFrom",
          args: [nft.address as Address, recipient as Address, BigInt(nft.tokenId), BigInt(1), "0x"],
        });
      }

      await sendUserOperation({
        uo: {
          target: nft.contract.address as Address,
          data: transferData,
        },
      });

      setShowTransferForm(false);
      setRecipient("");
      onClose();
    } catch (error) {
      console.error("Transfer failed:", error);
    } finally {
      setIsTransferring(false);
    }
  };

  const openInOpenSea = () => {
    const openseaUrl = `https://opensea.io/assets/${nft.contract.address}/${nft.tokenId}`;
    window.open(openseaUrl, "_blank");
  };

  if (!isOpen || !nft) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-xl font-semibold">
              {nft.name || `${nft.contract.name} #${nft.tokenId}`}
            </h3>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 text-xl"
            >
              ✕
            </button>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="relative w-full h-64">
              <Image
                src={nft.image?.cachedUrl || nft.image?.originalUrl || "/placeholder-nft.svg"}
                alt={nft.name || "NFT"}
                fill
                className="object-cover rounded-lg shadow-md"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "/placeholder-nft.svg";
                }}
              />
            </div>

            <div className="space-y-4">
              <div>
                <h4 className="font-semibold text-gray-700">Collection</h4>
                <p className="text-gray-600">{nft.contract.name || "Unknown Collection"}</p>
              </div>

              <div>
                <h4 className="font-semibold text-gray-700">Token ID</h4>
                <p className="text-gray-600">#{nft.tokenId}</p>
              </div>

              <div>
                <h4 className="font-semibold text-gray-700">Token Type</h4>
                <p className="text-gray-600">{nft.contract.tokenType}</p>
              </div>

              {nft.description && (
                <div>
                  <h4 className="font-semibold text-gray-700">Description</h4>
                  <p className="text-gray-600 text-sm">{nft.description}</p>
                </div>
              )}

              {nft.raw?.metadata?.attributes && nft.raw.metadata.attributes.length > 0 && (
                <div>
                  <h4 className="font-semibold text-gray-700 mb-2">Attributes</h4>
                  <div className="grid grid-cols-2 gap-2">
                    {nft.raw.metadata.attributes.slice(0, 6).map((attr: any, index: number) => (
                      <div key={index} className="bg-gray-50 p-2 rounded text-xs">
                        <p className="font-medium text-gray-700">{attr.trait_type}</p>
                        <p className="text-gray-600">{attr.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex space-x-2 pt-4">
                <button
                  onClick={openInOpenSea}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  View on OpenSea
                </button>
                <button
                  onClick={() => setShowTransferForm(!showTransferForm)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Transfer
                </button>
              </div>

              {showTransferForm && (
                <div className="border-t pt-4 space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Recipient Address
                    </label>
                    <input
                      type="text"
                      value={recipient}
                      onChange={(e) => setRecipient(e.target.value)}
                      placeholder="0x..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => setShowTransferForm(false)}
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleTransfer}
                      disabled={!recipient || isTransferring}
                      className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
                    >
                      {isTransferring ? "Transferring..." : "Transfer NFT"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const NFTGallery: React.FC = () => {
  const { nfts, nftsByCollection, totalNFTs, totalCollections, isLoading, error, refetch } = useNFTPortfolio({});
  const [selectedNFT, setSelectedNFT] = useState<any>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "collection">("grid");

  const handleNFTClick = (nft: any) => {
    setSelectedNFT(nft);
    setIsDetailModalOpen(true);
  };

  const closeDetailModal = () => {
    setIsDetailModalOpen(false);
    setSelectedNFT(null);
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold mb-4">NFT Gallery</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="aspect-square bg-gray-200 rounded-lg mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-1"></div>
              <div className="h-3 bg-gray-200 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold mb-4">NFT Gallery</h2>
        <div className="text-red-600 text-center py-8">
          <p>Failed to load NFT data</p>
          <button
            onClick={() => refetch()}
            className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-semibold">NFT Gallery</h2>
          <p className="text-sm text-gray-600">
            {totalNFTs} NFTs across {totalCollections} collections
          </p>
        </div>
        <div className="flex space-x-2">
          <button
            onClick={() => setViewMode("grid")}
            className={`px-3 py-1 text-sm rounded ${
              viewMode === "grid" ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-700"
            }`}
          >
            Grid
          </button>
          <button
            onClick={() => setViewMode("collection")}
            className={`px-3 py-1 text-sm rounded ${
              viewMode === "collection" ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-700"
            }`}
          >
            Collections
          </button>
          <button
            onClick={() => refetch()}
            className="text-blue-600 hover:text-blue-800 text-sm"
          >
            Refresh
          </button>
        </div>
      </div>

      {totalNFTs === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <div className="text-4xl mb-4">🖼️</div>
          <p className="text-lg mb-2">No NFTs found</p>
          <p className="text-sm">Your NFT collection will appear here</p>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {nfts.map((nft, index) => (
            <div
              key={`${nft.contract.address}-${nft.tokenId}-${index}`}
              onClick={() => handleNFTClick(nft)}
              className="cursor-pointer group"
            >
              <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden mb-2 group-hover:shadow-lg transition-shadow relative">
                <Image
                  src={nft.image?.cachedUrl || nft.image?.thumbnailUrl || "/placeholder-nft.svg"}
                  alt={nft.name || "NFT"}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "/placeholder-nft.svg";
                  }}
                />
              </div>
              <h3 className="font-medium text-sm truncate">
                {nft.name || `${nft.contract.name} #${nft.tokenId}`}
              </h3>
              <p className="text-xs text-gray-500 truncate">
                {nft.contract.name || "Unknown Collection"}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(nftsByCollection).map(([collectionName, collectionNFTs]) => (
            <div key={collectionName}>
              <h3 className="text-lg font-semibold mb-3">
                {collectionName} ({collectionNFTs.length})
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {collectionNFTs.map((nft, index) => (
                  <div
                    key={`${nft.contract.address}-${nft.tokenId}-${index}`}
                    onClick={() => handleNFTClick(nft)}
                    className="cursor-pointer group"
                  >
                    <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden mb-1 group-hover:shadow-lg transition-shadow relative">
                      <Image
                        src={nft.image?.cachedUrl || nft.image?.thumbnailUrl || "/placeholder-nft.svg"}
                        alt={nft.name || "NFT"}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = "/placeholder-nft.svg";
                        }}
                      />
                    </div>
                    <p className="text-xs text-center truncate">#{nft.tokenId}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <NFTDetailModal
        nft={selectedNFT}
        isOpen={isDetailModalOpen}
        onClose={closeDetailModal}
      />
    </div>
  );
};
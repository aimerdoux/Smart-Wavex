import { useState, useEffect } from "react";
import {
  ExternalLink,
  Loader2,
  PlusCircle,
  ImageIcon,
  CheckCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";
import { useReadNFTData } from "@/app/hooks/web3/useReadNFTData";
import { useMint } from "@/app/hooks/web3/useMintNFT";
import { useSmartAccountClient } from "@account-kit/react";
import { NFT_CONTRACT_ADDRESS } from "@/lib/constants";

export default function NftMintCard() {
  const [isImageLoading, setIsImageLoading] = useState(true);
  const [showSuccess, setShowSuccess] = useState(true);

  const { client } = useSmartAccountClient({});

  const { uri, count, isLoadingCount, refetchCount } = useReadNFTData({
    contractAddress: NFT_CONTRACT_ADDRESS,
    ownerAddress: client?.account?.address,
  });

  const { isMinting, handleMint, error, transactionUrl } = useMint({
    onSuccess: () => {
      refetchCount();
    },
  });

  // Reset success animation when new transaction appears
  useEffect(() => {
    if (transactionUrl) {
      setShowSuccess(true);
      const timer = setTimeout(() => {
        setShowSuccess(false);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [transactionUrl]);

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-0">
        <div className="flex justify-between items-center">
          <div>
            <CardTitle className="mb-2">Mint an NFT with no gas fees</CardTitle>
            <CardDescription>
              Users can mint, trade, and swap with no gas fees or signing
              through gas sponsorship. Try it out.
            </CardDescription>
          </div>
          <Badge
            className="ml-2 px-4 py-2 flex items-center justify-center whitespace-nowrap text-lg font-semibold"
            variant="outline"
          >
            {isLoadingCount ? "..." : count ?? 0} NFTs
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="relative rounded-lg overflow-hidden bg-gradient-to-br from-primary/5 to-primary/10 border">
          {isImageLoading && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-full h-full flex items-center justify-center">
                <Loader2 className="animate-spin h-8 w-8 text-primary/40" />
              </div>
            </div>
          )}
          <div className="aspect-[4/3] md:aspect-[16/9] w-full relative">
            <Image
              src={uri ?? ""}
              alt="NFT Image"
              fill
              className={cn(
                "object-cover transition-opacity duration-500",
                isImageLoading ? "opacity-0" : "opacity-100"
              )}
              onLoad={() => setIsImageLoading(false)}
            />
          </div>
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-4">
            <h3 className="font-semibold text-lg text-white">
              Smart Wallet Quickstart NFT
            </h3>
            <p className="text-sm opacity-90 text-white">
              Demo collection • Gas-free minting
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-start space-x-2">
              <div className="flex-shrink-0 mt-0.5">
                <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="flex-1">
                <p className="text-sm text-red-600 break-words">
                  {(() => {
                    const errorMessage = error.toLowerCase();
                    if (errorMessage.includes('user rejected') || errorMessage.includes('user denied')) {
                      return 'Transaction was rejected. Please try again and approve the transaction.';
                    } else if (errorMessage.includes('insufficient funds') || errorMessage.includes('balance')) {
                      return 'Insufficient funds to complete the minting transaction.';
                    } else if (errorMessage.includes('network') || errorMessage.includes('rpc')) {
                      return 'Network error. Please check your connection and try again.';
                    } else if (errorMessage.includes('failed to find user operation')) {
                      return 'Transaction is processing. This may take a few moments to appear in your wallet.';
                    } else if (errorMessage.includes('rate limit') || errorMessage.includes('too many requests')) {
                      return 'Too many requests. Please wait a moment and try again.';
                    } else {
                      return `Minting failed: ${error}`;
                    }
                  })()}
                </p>
                <button
                  onClick={handleMint}
                  className="mt-2 text-xs text-red-700 hover:text-red-900 underline"
                >
                  Try again
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-col sm:flex-row gap-4 items-center">
          <Button
            className="w-full sm:w-auto gap-2 relative overflow-hidden group"
            size="lg"
            onClick={handleMint}
            disabled={isMinting}
          >
            <span
              className={cn(
                "flex items-center gap-2 transition-transform duration-300",
                isMinting ? "translate-y-10" : ""
              )}
            >
              <PlusCircle className="h-[18px] w-[18px]" />
              Mint New NFT
            </span>
            <span
              className={cn(
                "absolute inset-0 flex items-center justify-center transition-transform duration-300",
                isMinting ? "translate-y-0" : "translate-y-10"
              )}
            >
              <Loader2 className="animate-spin h-5 w-5 mr-2" />
              Minting...
            </span>
          </Button>

          <div className="flex-1"></div>

          {transactionUrl && (
            <Button
              variant="outline"
              size="lg"
              className={cn(
                "gap-2 w-full sm:w-auto relative overflow-hidden transition-all duration-500",
                "border-green-400 text-green-700 hover:bg-green-50",
                "animate-in fade-in duration-700"
              )}
            >
              <Link
                href={transactionUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 w-full sm:w-auto"
              >
                {showSuccess ? (
                  <>
                    <div
                      className="absolute inset-0 bg-gradient-to-r from-green-400 to-green-600 opacity-10"
                      style={{
                        animation: "sweep 1.5s ease-out",
                      }}
                    />
                    <span className="relative z-10">Successful mint!</span>
                    <CheckCircle className="h-4 w-4 relative z-10" />
                    <style jsx>{`
                      @keyframes sweep {
                        0% {
                          transform: translateX(-100%);
                          opacity: 0;
                        }
                        50% {
                          opacity: 0.2;
                        }
                        100% {
                          transform: translateX(100%);
                          opacity: 0;
                        }
                      }
                    `}</style>
                  </>
                ) : (
                  <>
                    <span>View Transaction</span>
                    <ExternalLink className="h-4 w-4" />
                  </>
                )}
              </Link>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

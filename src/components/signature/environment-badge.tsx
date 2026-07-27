import { getDataMode, getContractAddress, STUDIONET_CHAIN } from "@/lib/genlayer/chain";
import { cn } from "@/lib/utils";

export function EnvironmentBadge({ className }: { className?: string }) {
  const mode = getDataMode();
  const contractAddress = getContractAddress();
  const isLive = mode === "studionet" && !!contractAddress;

  return (
    <div
      className={cn(
        "flex items-center gap-2 border px-2.5 py-1 font-mono text-[11px] uppercase tracking-wide",
        isLive ? "border-evidence text-evidence" : "border-provisional text-carbon",
        className
      )}
      title={
        isLive
          ? `Reading from the Threadmark Intelligent Contract on ${STUDIONET_CHAIN.name} (chain ${STUDIONET_CHAIN.chainId}). ${STUDIONET_CHAIN.name} is a development network. Nothing here is production-permanent.`
          : `No contract is deployed yet. ${STUDIONET_CHAIN.name} (chain ${STUDIONET_CHAIN.chainId}) is a development network; this view is empty until the Threadmark Intelligent Contract is deployed.`
      }
    >
      <span className={cn("size-1.5 rounded-full", isLive ? "bg-evidence" : "bg-provisional")} />
      {isLive ? "StudioNet 61999" : "Awaiting StudioNet deployment"}
    </div>
  );
}

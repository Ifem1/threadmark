import { formatCredits } from "@/lib/formatting";

export function RewardReceipt({ credits }: { credits: number }) {
  return <div className="border-l-2 border-verified pl-3"><p className="font-mono text-[10px] uppercase tracking-wide text-muted-carbon">Knowledge credits</p><p className="font-mono text-lg text-verified">+{formatCredits(credits)}</p><p className="text-[11px] text-muted-carbon">Non-monetary contract-tracked reward</p></div>;
}

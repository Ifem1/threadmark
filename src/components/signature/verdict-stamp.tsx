import type { Verdict } from "@/types/domain";
import { VERDICT_LABELS } from "@/types/domain";
import { cn } from "@/lib/utils";

export function VerdictStamp({ verdict, className }: { verdict: Verdict; className?: string }) {
  const accepted = verdict === "ACCEPTED";
  return (
    <span className={cn("inline-flex -rotate-1 border-2 px-2 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.13em]", accepted ? "border-verified text-verified" : "border-rejected text-rejected", className)} aria-label={`Adjudication verdict: ${VERDICT_LABELS[verdict]}`}>
      {VERDICT_LABELS[verdict]}
    </span>
  );
}

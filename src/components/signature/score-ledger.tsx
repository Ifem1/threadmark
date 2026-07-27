import type { Finding } from "@/types/domain";
import { formatScore } from "@/lib/formatting";

const scores: Array<[string, keyof Finding]> = [
  ["Fidelity", "fidelityScore"],
  ["Novelty", "noveltyScore"],
  ["Relevance", "relevanceScore"],
  ["Information", "informationValueScore"],
];

export function ScoreLedger({ finding }: { finding: Finding }) {
  return (
    <dl className="grid grid-cols-2 border-l border-t sm:grid-cols-4">
      {scores.map(([label, key]) => (
        <div key={key} className="border-b border-r p-3">
          <dt className="font-mono text-[10px] uppercase tracking-wide text-muted-carbon">{label}</dt>
          <dd className="mt-1 font-mono text-2xl">{formatScore(finding[key] as number | undefined)}<span className="text-xs text-muted-carbon">/100</span></dd>
        </div>
      ))}
    </dl>
  );
}

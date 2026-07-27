import type { Finding } from "@/types/domain";

export function ProvenanceTrail({ finding }: { finding: Finding }) {
  const steps = [
    ["Evidence", finding.sourceDomain],
    ["Scout", finding.contributorAddress],
    ["Adjudication", finding.verdict ?? "Pending"],
    ["Final state", finding.consensusStage],
  ];
  return <ol className="grid border-l border-t sm:grid-cols-4" aria-label="Provenance trail">{steps.map(([title, detail], index) => <li key={title} className="border-b border-r p-4"><span className="font-mono text-[10px] text-vermilion">0{index + 1}</span><h3 className="mt-1 text-xs font-semibold uppercase tracking-wide">{title}</h3><p className="mt-2 break-all font-mono text-[10px] leading-4 text-muted-carbon">{detail}</p></li>)}</ol>;
}

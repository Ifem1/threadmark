import type { ConsensusStage } from "@/types/domain";
import { CONSENSUS_STAGE_LABELS } from "@/types/domain";

const stages: ConsensusStage[] = ["SUBMITTED", "LEADER_EVALUATING", "VALIDATORS_REVIEWING", "FINALITY_WINDOW", "FINALIZED"];

export function ConsensusRibbon({ stage }: { stage: ConsensusStage }) {
  const current = stages.includes(stage) ? stages.indexOf(stage) : stage === "FAILED" ? -1 : 2;
  return (
    <ol className="grid border-l border-t sm:grid-cols-5" aria-label={`Consensus progress: ${CONSENSUS_STAGE_LABELS[stage]}`}>
      {stages.map((item, index) => (
        <li key={item} className={`border-b border-r p-3 font-mono text-[10px] uppercase tracking-wide ${index <= current ? "bg-carbon text-archive-paper" : "text-muted-carbon"}`} aria-current={item === stage ? "step" : undefined}>
          <span className="mr-2 opacity-60">0{index + 1}</span>{CONSENSUS_STAGE_LABELS[item]}
        </li>
      ))}
    </ol>
  );
}

import type { ConsensusStage } from "@/types/domain";

// Shared vocabulary for rendering GenLayer transaction/consensus stages in
// the UI (ConsensusRibbon, TransactionDrawer). Kept separate from contract.ts
// so the UI can depend on this without depending on genlayer-js internals.

export const STAGE_ORDER: ConsensusStage[] = [
  "SUBMITTED",
  "LEADER_EVALUATING",
  "VALIDATORS_REVIEWING",
  "PROVISIONALLY_ACCEPTED",
  "FINALITY_WINDOW",
  "FINALIZED",
];

export function stageIndex(stage: ConsensusStage): number {
  const i = STAGE_ORDER.indexOf(stage);
  return i === -1 ? 0 : i;
}

export function isTerminalStage(stage: ConsensusStage): boolean {
  return stage === "FINALIZED" || stage === "FAILED" || stage === "PROVISIONALLY_REJECTED";
}

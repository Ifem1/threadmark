import type { Address } from "@/types/domain";

export const THREADMARK_METHODS = {
  protocolStats: "get_protocol_stats",
  contractConfig: "get_contract_config",
  threads: "get_threads",
  thread: "get_thread",
  threadFindings: "get_thread_findings",
  threadAcceptedMarks: "get_thread_accepted_marks",
  finding: "get_finding",
  contributor: "get_contributor",
  contributors: "get_contributors",
  contributorFindings: "get_contributor_findings",
  exactDuplicate: "check_exact_source_duplicate",
  createThread: "create_thread",
  closeThread: "close_thread",
  reopenThread: "reopen_thread",
  submitFinding: "submit_finding",
  submitCorrection: "submit_correction",
} as const;

export type ContractRecord = Record<string, unknown>;

export interface ProtocolStats extends ContractRecord {
  network: string;
  chainId: number | bigint;
  paused: boolean;
  threadCount: number | bigint;
  openThreadCount: number | bigint;
  findingCount: number | bigint;
  acceptedMarkCount: number | bigint;
  contributorCount: number | bigint;
  totalCreditsAwarded: number | bigint;
  rewardUnit: string;
}

export function requireContractAddress(): Address {
  const address = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS;
  if (!address) {
    throw new Error(
      "Threadmark is not configured: set NEXT_PUBLIC_CONTRACT_ADDRESS to the deployed StudioNet contract address."
    );
  }
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) {
    throw new Error("NEXT_PUBLIC_CONTRACT_ADDRESS is not a valid 20-byte address.");
  }
  return address as Address;
}

// Core domain types for Threadmark: a provenance-backed knowledge adjudication network.

export type Address = `0x${string}`;

export type SourceType =
  | "NEWS"
  | "RESEARCH_PAPER"
  | "OFFICIAL_ANNOUNCEMENT"
  | "REPOSITORY"
  | "REGULATORY_FILING"
  | "BLOG_POST"
  | "DATASET"
  | "SOCIAL_POST";

export type Verdict =
  | "ACCEPTED"
  | "DUPLICATE"
  | "OUT_OF_SCOPE"
  | "UNVERIFIABLE"
  | "MISLEADING"
  | "LOW_SIGNAL"
  | "STALE"
  | "NEEDS_MORE_EVIDENCE";

export type ConsensusStage =
  | "DRAFT"
  | "PREPARING"
  | "AWAITING_CONFIRMATION"
  | "SUBMITTED"
  | "LEADER_EVALUATING"
  | "VALIDATORS_REVIEWING"
  | "PROVISIONALLY_ACCEPTED"
  | "PROVISIONALLY_REJECTED"
  | "FINALITY_WINDOW"
  | "FINALIZED"
  | "FAILED"
  | "APPEALED";

export type FindingStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "SUPERSEDED";

export type ThreadCategory =
  | "PROTOCOL_ECOSYSTEM"
  | "AUTONOMOUS_AGENTS"
  | "OPEN_SOURCE_MODELS"
  | "AI_GOVERNANCE"
  | "ENERGY_STORAGE"
  | "CYBERSECURITY"
  | "CLIMATE_ADAPTATION"
  | "AFRICAN_TECH_INFRASTRUCTURE";

export type ThreadStatus = "OPEN" | "CLOSED";

export type MarkRelation =
  | "FOUNDATIONAL"
  | "NEW_DEVELOPMENT"
  | "CONFIRMATION"
  | "CORRECTION"
  | "CONTRADICTION"
  | "SUPERSEDING_UPDATE";

export interface Thread {
  id: string;
  title: string;
  description: string;
  researchQuestion: string;
  category: ThreadCategory;
  acceptedSourceTypes: SourceType[];
  /** ISO date (YYYY-MM-DD); empty string means no freshness cutoff is enforced. */
  freshnessCutoff: string;
  minimumSummaryLength: number;
  maximumSummaryLength: number;
  rewardCredits: number;
  curatorAddress: Address;
  status: ThreadStatus;
  /** Empty string: this contract does not expose a reliable on-chain timestamp for thread creation. */
  createdAt: string;
  acceptedMarkCount: number;
  openFindingCount: number;
  correctionCount: number;
  totalPointsAwarded: number;
  activityPulse: number; // 0-100 relative activity score derived from finding/accepted counts
}

export type SubmissionKind = "FINDING" | "CORRECTION";
export type EvidenceStatus = "FETCHED" | "FAILED_FETCH" | "EMPTY_SOURCE" | "UNSUPPORTED_SOURCE" | "LLM_ERROR";

export interface Finding {
  id: string;
  threadId: string;
  contributorAddress: Address;
  submissionKind: SubmissionKind;
  sourceUrl: string;
  sourceDomain: string;
  sourceTitle: string;
  sourceType: SourceType;
  publicationDate: string;
  /** Empty string: this contract does not expose a reliable on-chain timestamp for submission. */
  submittedAt: string;
  contributorSummary: string;
  keyClaims: string[];
  whyItIsNew: string;
  relatedMarkId?: string;
  transactionHash?: string;
  status: FindingStatus;
  adjudicated: boolean;
  verdict?: Verdict;
  fidelityScore?: number;
  noveltyScore?: number;
  relevanceScore?: number;
  informationValueScore?: number;
  evidenceStatus?: EvidenceStatus;
  confidenceBps?: number;
  rewardCredits?: number;
  adjudicationReason?: string;
  consensusStage: ConsensusStage;
  finalizedAt?: string;
  markRelation?: MarkRelation;
}

export interface Contributor {
  address: Address;
  displayName?: string;
  credits: number;
  acceptedCount: number;
  rejectedCount: number;
  submittedCount: number;
  acceptanceRate: number;
  avgNovelty: number;
  avgFidelity: number;
  avgRelevance: number;
  avgConsistency: number;
  threadsContributedTo: string[];
  currentStreak: number;
  rank: number;
  joinedAt: string;
}

export type ActivityType =
  | "THREAD_CREATED"
  | "FINDING_SUBMITTED"
  | "LEADER_ASSIGNED"
  | "VALIDATOR_REVIEW"
  | "PROVISIONAL_VERDICT"
  | "FINALITY_ENTERED"
  | "FINDING_FINALIZED"
  | "CREDITS_AWARDED"
  | "CORRECTION_SUBMITTED"
  | "MARK_SUPERSEDED"
  | "TRANSACTION_FAILED";

export interface ActivityRecord {
  id: string;
  type: ActivityType;
  timestamp: string;
  threadId: string;
  findingId?: string;
  contributorAddress?: Address;
  verdict?: Verdict;
  consensusStage?: ConsensusStage;
  transactionHash?: string;
  detail: string;
}

export interface TransactionState {
  operation: "CREATE_THREAD" | "SUBMIT_FINDING" | "SUBMIT_CORRECTION";
  transactionHash: string;
  stage: ConsensusStage;
  explanation: string;
  startedAt: string;
  updatedAt: string;
  explorerUrl?: string;
  error?: string;
}

export interface Leaderboard {
  entries: Contributor[];
  scope: "OVERALL" | "WEEK" | "MONTH" | "NOVELTY" | "FIDELITY" | "ACCEPTED" | "THREAD";
}

export const VERDICT_LABELS: Record<Verdict, string> = {
  ACCEPTED: "Accepted",
  DUPLICATE: "Duplicate",
  OUT_OF_SCOPE: "Out of scope",
  UNVERIFIABLE: "Unverifiable",
  MISLEADING: "Misleading",
  LOW_SIGNAL: "Low signal",
  STALE: "Stale",
  NEEDS_MORE_EVIDENCE: "Needs more evidence",
};

export const VERDICT_REASONS: Record<Verdict, string> = {
  ACCEPTED: "The submission meets the thread's verifiability, relevance, fidelity and novelty bar.",
  DUPLICATE: "This source covers information already represented by an existing knowledge mark.",
  OUT_OF_SCOPE: "The source does not address the thread's research question or inclusion criteria.",
  UNVERIFIABLE: "The submitted page did not expose enough accessible evidence for independent validation.",
  MISLEADING: "The summary makes a material claim that is not supported by the source.",
  LOW_SIGNAL: "The submission is related to the topic but does not materially expand the existing thread.",
  STALE: "The information falls outside the thread's freshness window.",
  NEEDS_MORE_EVIDENCE: "The claim may be relevant, but the current source does not establish it strongly enough.",
};

export const CONSENSUS_STAGE_LABELS: Record<ConsensusStage, string> = {
  DRAFT: "Draft",
  PREPARING: "Preparing",
  AWAITING_CONFIRMATION: "Awaiting confirmation",
  SUBMITTED: "Submitted",
  LEADER_EVALUATING: "Leader evaluating",
  VALIDATORS_REVIEWING: "Validators reviewing",
  PROVISIONALLY_ACCEPTED: "Provisionally accepted",
  PROVISIONALLY_REJECTED: "Provisionally rejected",
  FINALITY_WINDOW: "Finality window",
  FINALIZED: "Finalized",
  FAILED: "Failed",
  APPEALED: "Appealed",
};

export const THREAD_CATEGORY_LABELS: Record<ThreadCategory, string> = {
  PROTOCOL_ECOSYSTEM: "GenLayer protocol & ecosystem",
  AUTONOMOUS_AGENTS: "Autonomous-agent commerce",
  OPEN_SOURCE_MODELS: "Open-source model releases",
  AI_GOVERNANCE: "AI regulation & governance",
  ENERGY_STORAGE: "Battery & energy storage",
  CYBERSECURITY: "Cybersecurity disclosures",
  CLIMATE_ADAPTATION: "Climate adaptation",
  AFRICAN_TECH_INFRASTRUCTURE: "African tech infrastructure",
};

export const SOURCE_TYPE_LABELS: Record<SourceType, string> = {
  NEWS: "News",
  RESEARCH_PAPER: "Research paper",
  OFFICIAL_ANNOUNCEMENT: "Official announcement",
  REPOSITORY: "Repository",
  REGULATORY_FILING: "Regulatory filing",
  BLOG_POST: "Blog post",
  DATASET: "Dataset",
  SOCIAL_POST: "Social post",
};

export const MARK_RELATION_LABELS: Record<MarkRelation, string> = {
  FOUNDATIONAL: "Foundational",
  NEW_DEVELOPMENT: "New development",
  CONFIRMATION: "Confirmation",
  CORRECTION: "Correction",
  CONTRADICTION: "Contradiction",
  SUPERSEDING_UPDATE: "Superseding update",
};

import type {
  Thread,
  Finding,
  Contributor,
  ActivityRecord,
  TransactionState,
  Leaderboard,
} from "@/types/domain";

export interface CreateThreadInput {
  title: string;
  description: string;
  researchQuestion: string;
  category: Thread["category"];
  acceptedSourceTypes: Thread["acceptedSourceTypes"];
  /** ISO date (YYYY-MM-DD) or empty string for no cutoff. */
  freshnessCutoff: string;
  minimumSummaryLength: number;
  maximumSummaryLength: number;
  rewardCredits: number;
}

export interface SubmitFindingInput {
  threadId: string;
  sourceUrl: string;
  sourceTitle: string;
  publicationDate: string;
  sourceType: Finding["sourceType"];
  contributorSummary: string;
  keyClaims: string[];
  whyItIsNew: string;
}

export interface SubmitCorrectionInput extends SubmitFindingInput {
  supersedesMarkId: string;
}

export interface PageParams {
  page?: number;
  pageSize?: number;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

/**
 * Boundary between the UI and the Threadmark Intelligent Contract.
 */
export interface KnowledgeAdapter {
  getThreads(params?: PageParams): Promise<Page<Thread>>;
  getFeaturedThreads(): Promise<Thread[]>;
  getThread(threadId: string): Promise<Thread | null>;
  getThreadFindings(threadId: string): Promise<Finding[]>;
  getKnowledgeMarks(params?: PageParams): Promise<Page<Finding>>;
  getKnowledgeMark(markId: string): Promise<Finding | null>;
  getFinding(findingId: string): Promise<Finding | null>;
  getContributor(address: string): Promise<Contributor | null>;
  getContributorFindings(address: string): Promise<Finding[]>;
  getLeaderboard(scope: Leaderboard["scope"], threadId?: string): Promise<Leaderboard>;
  getActivity(params?: PageParams): Promise<Page<ActivityRecord>>;

  createThread(input: CreateThreadInput): Promise<TransactionState>;
  submitFinding(input: SubmitFindingInput): Promise<TransactionState>;
  submitCorrection(input: SubmitCorrectionInput): Promise<TransactionState>;
  getTransactionState(transactionHash: string): Promise<TransactionState | null>;
}

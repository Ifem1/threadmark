import {
  ExecutionResult,
  TransactionStatus,
  transactionsStatusNumberToName,
  type CalldataEncodable,
  type GenLayerTransaction,
  type TransactionHash,
} from "genlayer-js/types";
import type {
  KnowledgeAdapter,
  CreateThreadInput,
  SubmitFindingInput,
  SubmitCorrectionInput,
  PageParams,
  Page,
} from "./knowledge-adapter";
import type {
  Address,
  ActivityRecord,
  ConsensusStage,
  Contributor,
  EvidenceStatus,
  Finding,
  Leaderboard,
  SourceType,
  SubmissionKind,
  Thread,
  ThreadCategory,
  TransactionState,
  Verdict,
} from "@/types/domain";
import { FINALIZED_STATE, createInjectedWriteClient, finalizedReadClient } from "@/lib/genlayer/client";
import { explorerTxUrl } from "@/lib/genlayer/chain";
import { requireContractAddress, THREADMARK_METHODS, type ContractRecord } from "@/lib/genlayer/contract";

const MAX_PAGE_SIZE = 50;
// Bounded scan across threads to build a global "what changed" feed; this
// contract only exposes accepted marks per-thread, not a global index.
const MAX_THREADS_FOR_GLOBAL_FEED = 30;

type TransactionMeta = Pick<TransactionState, "operation" | "startedAt">;

const transactionMeta = new Map<string, TransactionMeta>();

function record(value: unknown): ContractRecord {
  if (value instanceof Map) return Object.fromEntries(value) as ContractRecord;
  if (value && typeof value === "object" && !Array.isArray(value)) return value as ContractRecord;
  throw new Error("The Threadmark contract returned an invalid record.");
}

function records(value: unknown): ContractRecord[] {
  if (!Array.isArray(value)) throw new Error("The Threadmark contract returned an invalid page.");
  return value.map(record);
}

function text(value: unknown, field: string): string {
  if (typeof value !== "string") throw new Error(`The Threadmark contract returned an invalid ${field}.`);
  return value;
}

function numeric(value: unknown, field: string): number {
  if (typeof value !== "number" && typeof value !== "bigint" && typeof value !== "string") {
    throw new Error(`The Threadmark contract returned an invalid ${field}.`);
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new Error(`The Threadmark contract returned an invalid ${field}.`);
  return parsed;
}

function bool(value: unknown, field: string): boolean {
  if (typeof value !== "boolean") throw new Error(`The Threadmark contract returned an invalid ${field}.`);
  return value;
}

function textArray(value: unknown, field: string): string[] {
  if (!Array.isArray(value) || value.some((entry) => typeof entry !== "string")) {
    throw new Error(`The Threadmark contract returned an invalid ${field}.`);
  }
  return value;
}

function sourceDomain(sourceUrl: string): string {
  try {
    return new URL(sourceUrl).hostname.replace(/^www\./, "");
  } catch {
    return sourceUrl;
  }
}

function asAddress(value: unknown): Address {
  const address = text(value, "address");
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) throw new Error("The Threadmark contract returned an invalid address.");
  return address as Address;
}

/** This contract's `_now()` always returns 0; no reliable on-chain timestamp exists. */
function optionalTimestamp(value: unknown): string {
  const n = numeric(value, "timestamp");
  return n > 0 ? String(n) : "";
}

function activityPulseFrom(findingCount: number, acceptedCount: number): number {
  return Math.max(0, Math.min(100, findingCount * 8 + acceptedCount * 12));
}

function asThread(raw: ContractRecord): Thread {
  const findingCount = numeric(raw.findingCount, "thread finding count");
  const acceptedCount = numeric(raw.acceptedCount, "thread accepted count");
  return {
    id: String(numeric(raw.threadId, "thread id")),
    title: text(raw.title, "thread title"),
    description: text(raw.description, "thread description"),
    researchQuestion: text(raw.researchQuestion, "research question"),
    category: text(raw.category, "thread category") as ThreadCategory,
    acceptedSourceTypes: textArray(raw.acceptedSourceTypes, "accepted source types") as SourceType[],
    freshnessCutoff: text(raw.freshnessCutoff, "freshness cutoff"),
    minimumSummaryLength: numeric(raw.minSummaryLength, "minimum summary length"),
    maximumSummaryLength: numeric(raw.maxSummaryLength, "maximum summary length"),
    rewardCredits: numeric(raw.rewardCredits, "reward credits"),
    curatorAddress: asAddress(raw.curator),
    status: text(raw.status, "thread status") as Thread["status"],
    createdAt: optionalTimestamp(raw.createdAt),
    acceptedMarkCount: acceptedCount,
    openFindingCount: findingCount,
    correctionCount: numeric(raw.correctionCount, "correction count"),
    totalPointsAwarded: numeric(raw.totalPointsAwarded, "total points awarded"),
    activityPulse: activityPulseFrom(findingCount, acceptedCount),
  };
}

function asFinding(raw: ContractRecord): Finding {
  const adjudication = record(raw.adjudication);
  const accepted = bool(raw.accepted, "finding accepted flag");
  const verdict = text(adjudication.verdict, "finding verdict") as Verdict;
  const sourceUrl = text(raw.sourceUrl, "source URL");
  const relatedMarkId = numeric(raw.relatedMarkId, "related mark id");
  return {
    id: String(numeric(raw.findingId, "finding id")),
    threadId: String(numeric(raw.threadId, "finding thread id")),
    contributorAddress: asAddress(raw.contributor),
    submissionKind: text(raw.submissionKind, "submission kind") as SubmissionKind,
    sourceUrl,
    sourceDomain: sourceDomain(sourceUrl),
    sourceTitle: text(raw.sourceTitle, "source title"),
    sourceType: text(raw.sourceType, "source type") as SourceType,
    publicationDate: text(raw.publicationDate, "publication date"),
    submittedAt: optionalTimestamp(raw.submittedAt),
    contributorSummary: text(raw.summary, "summary"),
    keyClaims: textArray(raw.keyClaims, "key claims"),
    whyItIsNew: text(raw.whyNew, "novelty explanation"),
    relatedMarkId: relatedMarkId > 0 ? String(relatedMarkId) : undefined,
    status: accepted ? "ACCEPTED" : "REJECTED",
    adjudicated: bool(raw.adjudicated, "finding adjudicated flag"),
    verdict,
    fidelityScore: numeric(adjudication.fidelityScore, "fidelity score"),
    noveltyScore: numeric(adjudication.noveltyScore, "novelty score"),
    relevanceScore: numeric(adjudication.relevanceScore, "relevance score"),
    informationValueScore: numeric(adjudication.informationValueScore, "information value score"),
    evidenceStatus: text(adjudication.evidenceStatus, "evidence status") as EvidenceStatus,
    confidenceBps: numeric(adjudication.confidenceBps, "confidence bps"),
    rewardCredits: numeric(raw.pointsAwarded, "finding reward"),
    adjudicationReason: text(adjudication.reason, "adjudication reason"),
    consensusStage: "FINALIZED",
  };
}

function contributorFrom(raw: ContractRecord): Contributor {
  const accepted = numeric(raw.acceptedCount, "accepted contribution count");
  const submitted = numeric(raw.submittedCount, "submitted contribution count");
  return {
    address: asAddress(raw.contributor),
    credits: numeric(raw.credits, "contributor credits"),
    acceptedCount: accepted,
    rejectedCount: numeric(raw.rejectedCount, "rejected contribution count"),
    submittedCount: submitted,
    acceptanceRate: submitted ? Math.round((accepted / submitted) * 100) : 0,
    avgNovelty: numeric(raw.averageNovelty, "average novelty"),
    avgFidelity: numeric(raw.averageFidelity, "average fidelity"),
    avgRelevance: numeric(raw.averageRelevance, "average relevance"),
    avgConsistency: numeric(raw.averageInformationValue, "average information value"),
    threadsContributedTo: [],
    currentStreak: 0,
    rank: 0,
    joinedAt: "",
  };
}

function pageParams(params?: PageParams): { page: number; pageSize: number; start: number } {
  const page = Math.max(1, Math.trunc(params?.page ?? 1));
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.trunc(params?.pageSize ?? 20)));
  return { page, pageSize, start: (page - 1) * pageSize + 1 };
}

function notFound(error: unknown): boolean {
  return error instanceof Error && /not found/i.test(error.message);
}

async function read<T>(functionName: string, args: CalldataEncodable[] = []): Promise<T> {
  const result = await finalizedReadClient.readContract({
    address: requireContractAddress(),
    functionName,
    args,
    jsonSafeReturn: true,
    transactionHashVariant: FINALIZED_STATE,
  });
  return result as unknown as T;
}

async function protocolStats(): Promise<ContractRecord> {
  return record(await read(THREADMARK_METHODS.protocolStats));
}

function operationFromReceipt(receipt: GenLayerTransaction): TransactionState["operation"] | null {
  const decoded = JSON.stringify(receipt.txDataDecoded ?? {});
  if (decoded.includes(THREADMARK_METHODS.createThread)) return "CREATE_THREAD";
  if (decoded.includes(THREADMARK_METHODS.submitCorrection)) return "SUBMIT_CORRECTION";
  if (decoded.includes(THREADMARK_METHODS.submitFinding)) return "SUBMIT_FINDING";
  return null;
}

function statusName(receipt: GenLayerTransaction): TransactionStatus {
  if (receipt.statusName) return receipt.statusName;
  if (typeof receipt.status === "string" && receipt.status in TransactionStatus) {
    return receipt.status as TransactionStatus;
  }
  return (transactionsStatusNumberToName as Record<string, TransactionStatus>)[String(receipt.status ?? 0)] ?? TransactionStatus.UNINITIALIZED;
}

function stageFor(receipt: GenLayerTransaction): ConsensusStage {
  if (receipt.txExecutionResultName === ExecutionResult.FINISHED_WITH_ERROR) return "FAILED";
  switch (statusName(receipt)) {
    case TransactionStatus.PROPOSING:
      return "LEADER_EVALUATING";
    case TransactionStatus.COMMITTING:
    case TransactionStatus.REVEALING:
      return "VALIDATORS_REVIEWING";
    case TransactionStatus.ACCEPTED:
    case TransactionStatus.READY_TO_FINALIZE:
      return "FINALITY_WINDOW";
    case TransactionStatus.APPEAL_COMMITTING:
    case TransactionStatus.APPEAL_REVEALING:
      return "APPEALED";
    case TransactionStatus.FINALIZED:
      return "FINALIZED";
    case TransactionStatus.CANCELED:
    case TransactionStatus.UNDETERMINED:
    case TransactionStatus.LEADER_TIMEOUT:
    case TransactionStatus.VALIDATORS_TIMEOUT:
      return "FAILED";
    default:
      return "SUBMITTED";
  }
}

function stageExplanation(stage: ConsensusStage): string {
  switch (stage) {
    case "LEADER_EVALUATING":
      return "The leader validator is independently evaluating the transaction and its evidence.";
    case "VALIDATORS_REVIEWING":
      return "Independent validators are committing and revealing their judgments.";
    case "FINALITY_WINDOW":
      return "The result was accepted and is in GenLayer's appeal/finality process.";
    case "APPEALED":
      return "The transaction is being reconsidered through GenLayer's appeal process.";
    case "FINALIZED":
      return "The result is finalized and permanent in GenLayer state.";
    case "FAILED":
      return "The transaction did not produce a finalized state change.";
    default:
      return "The transaction was submitted to GenLayer and is waiting for validator processing.";
  }
}

async function write(
  operation: TransactionState["operation"],
  functionName: string,
  args: CalldataEncodable[]
): Promise<TransactionState> {
  const client = await createInjectedWriteClient();
  const hash = (await client.writeContract({
    address: requireContractAddress(),
    functionName,
    args,
    value: BigInt(0),
  })) as string;
  if (!/^0x[0-9a-fA-F]{64}$/.test(hash)) throw new Error("GenLayer did not return a valid transaction hash.");
  const startedAt = new Date().toISOString();
  transactionMeta.set(hash, { operation, startedAt });
  return {
    operation,
    transactionHash: hash,
    stage: "SUBMITTED",
    explanation: stageExplanation("SUBMITTED"),
    startedAt,
    updatedAt: startedAt,
    explorerUrl: explorerTxUrl(hash),
  };
}

export class GenLayerKnowledgeAdapter implements KnowledgeAdapter {
  async getThreads(params?: PageParams): Promise<Page<Thread>> {
    const { page, pageSize, start } = pageParams(params);
    const [stats, rawItems] = await Promise.all([
      protocolStats(),
      read(THREADMARK_METHODS.threads, [start, pageSize]),
    ]);
    return {
      items: records(rawItems).map(asThread),
      total: numeric(stats.threadCount, "thread total"),
      page,
      pageSize,
    };
  }

  async getFeaturedThreads(): Promise<Thread[]> {
    const page = await this.getThreads({ page: 1, pageSize: MAX_PAGE_SIZE });
    return page.items
      .sort((left, right) => right.acceptedMarkCount - left.acceptedMarkCount || right.openFindingCount - left.openFindingCount)
      .slice(0, 6);
  }

  async getThread(threadId: string): Promise<Thread | null> {
    const id = Number(threadId);
    if (!Number.isInteger(id) || id <= 0) return null;
    try {
      return asThread(record(await read(THREADMARK_METHODS.thread, [id])));
    } catch (error) {
      if (notFound(error)) return null;
      throw error;
    }
  }

  async getThreadFindings(threadId: string): Promise<Finding[]> {
    const id = Number(threadId);
    if (!Number.isInteger(id) || id <= 0) return [];
    const thread = await this.getThread(threadId);
    if (!thread) return [];
    const total = thread.openFindingCount;
    if (total <= 0) return [];
    const output: Finding[] = [];
    for (let start = 1; start <= total; start += MAX_PAGE_SIZE) {
      const batch = records(await read(THREADMARK_METHODS.threadFindings, [id, start, MAX_PAGE_SIZE]));
      output.push(...batch.map(asFinding));
    }
    return output;
  }

  async getKnowledgeMarks(params?: PageParams): Promise<Page<Finding>> {
    const { page, pageSize } = pageParams(params);
    const threadsPage = await this.getThreads({ page: 1, pageSize: MAX_THREADS_FOR_GLOBAL_FEED });
    const perThread = await Promise.all(
      threadsPage.items
        .filter((thread) => thread.acceptedMarkCount > 0)
        .map(async (thread) => {
          const output: Finding[] = [];
          const total = thread.acceptedMarkCount;
          for (let start = 1; start <= total; start += MAX_PAGE_SIZE) {
            const batch = records(
              await read(THREADMARK_METHODS.threadAcceptedMarks, [Number(thread.id), start, Math.min(MAX_PAGE_SIZE, total)])
            );
            output.push(...batch.map(asFinding));
          }
          return output;
        })
    );
    const all = perThread.flat().sort((a, b) => Number(b.id) - Number(a.id));
    const startIndex = (page - 1) * pageSize;
    return {
      items: all.slice(startIndex, startIndex + pageSize),
      total: all.length,
      page,
      pageSize,
    };
  }

  async getKnowledgeMark(markId: string): Promise<Finding | null> {
    const finding = await this.getFinding(markId);
    return finding?.status === "ACCEPTED" ? finding : null;
  }

  async getFinding(findingId: string): Promise<Finding | null> {
    const id = Number(findingId);
    if (!Number.isInteger(id) || id <= 0) return null;
    try {
      return asFinding(record(await read(THREADMARK_METHODS.finding, [id])));
    } catch (error) {
      if (notFound(error)) return null;
      throw error;
    }
  }

  async getContributor(address: string): Promise<Contributor | null> {
    try {
      const raw = record(await read(THREADMARK_METHODS.contributor, [address]));
      const registered = bool(raw.registered, "contributor registered flag");
      if (!registered) return null;
      return contributorFrom(raw);
    } catch (error) {
      if (notFound(error)) return null;
      throw error;
    }
  }

  async getContributorFindings(address: string): Promise<Finding[]> {
    try {
      const profile = record(await read(THREADMARK_METHODS.contributor, [address]));
      const total = numeric(profile.submittedCount, "submitted contribution count");
      if (total <= 0) return [];
      const output: Finding[] = [];
      for (let start = 1; start <= total; start += MAX_PAGE_SIZE) {
        const batch = records(await read(THREADMARK_METHODS.contributorFindings, [address, start, MAX_PAGE_SIZE]));
        output.push(...batch.map(asFinding));
      }
      return output;
    } catch (error) {
      if (notFound(error)) return [];
      throw error;
    }
  }

  async getLeaderboard(scope: Leaderboard["scope"]): Promise<Leaderboard> {
    const stats = await protocolStats();
    const contributorTotal = numeric(stats.contributorCount, "contributor total");
    const output: Contributor[] = [];
    for (let start = 1; start <= contributorTotal; start += MAX_PAGE_SIZE) {
      const batch = records(await read(THREADMARK_METHODS.contributors, [start, MAX_PAGE_SIZE]));
      output.push(...batch.map(contributorFrom));
    }
    let entries = output;
    if (scope === "NOVELTY") entries = [...entries].sort((a, b) => b.avgNovelty - a.avgNovelty);
    else if (scope === "FIDELITY") entries = [...entries].sort((a, b) => b.avgFidelity - a.avgFidelity);
    else if (scope === "ACCEPTED") entries = [...entries].sort((a, b) => b.acceptedCount - a.acceptedCount);
    else entries = [...entries].sort((a, b) => b.credits - a.credits);
    // This contract has no submission timestamps or thread-membership index
    // for contributors, so WEEK/MONTH/THREAD scopes fall back to the overall
    // leaderboard rather than fabricating a time or thread filter.
    entries = entries.map((entry, index) => ({ ...entry, rank: index + 1 }));
    return { entries, scope };
  }

  async getActivity(params?: PageParams): Promise<Page<ActivityRecord>> {
    // This contract does not expose an activity/event log endpoint.
    const { page, pageSize } = pageParams(params);
    return { items: [], total: 0, page, pageSize };
  }

  async createThread(input: CreateThreadInput): Promise<TransactionState> {
    return write("CREATE_THREAD", THREADMARK_METHODS.createThread, [
      input.title,
      input.description,
      input.researchQuestion,
      input.category,
      JSON.stringify(input.acceptedSourceTypes),
      input.freshnessCutoff,
      input.minimumSummaryLength,
      input.maximumSummaryLength,
      input.rewardCredits,
    ]);
  }

  async submitFinding(input: SubmitFindingInput): Promise<TransactionState> {
    return write("SUBMIT_FINDING", THREADMARK_METHODS.submitFinding, [
      Number(input.threadId),
      input.sourceUrl,
      input.sourceTitle,
      input.sourceType,
      input.publicationDate,
      input.contributorSummary,
      JSON.stringify(input.keyClaims),
      input.whyItIsNew,
    ]);
  }

  async submitCorrection(input: SubmitCorrectionInput): Promise<TransactionState> {
    return write("SUBMIT_CORRECTION", THREADMARK_METHODS.submitCorrection, [
      Number(input.threadId),
      Number(input.supersedesMarkId),
      input.sourceUrl,
      input.sourceTitle,
      input.sourceType,
      input.publicationDate,
      input.contributorSummary,
      JSON.stringify(input.keyClaims),
      input.whyItIsNew,
    ]);
  }

  async getTransactionState(transactionHash: string): Promise<TransactionState | null> {
    if (!/^0x[0-9a-fA-F]{64}$/.test(transactionHash)) return null;
    const receipt = await finalizedReadClient.getTransaction({ hash: transactionHash as TransactionHash });
    const meta = transactionMeta.get(transactionHash);
    const operation = meta?.operation ?? operationFromReceipt(receipt);
    if (!operation) return null;
    const stage = stageFor(receipt);
    const updatedAt = new Date().toISOString();
    return {
      operation,
      transactionHash,
      stage,
      explanation: stageExplanation(stage),
      startedAt: meta?.startedAt ?? updatedAt,
      updatedAt,
      explorerUrl: explorerTxUrl(transactionHash),
      error: stage === "FAILED" ? "The transaction failed, timed out, was canceled, or execution returned an error." : undefined,
    };
  }
}

export const genLayerKnowledgeAdapter = new GenLayerKnowledgeAdapter();

"use client";

import { ExternalLink, X } from "lucide-react";
import type { TransactionState } from "@/types/domain";
import { CONSENSUS_STAGE_LABELS } from "@/types/domain";
import { formatDateTime, shortenTxHash } from "@/lib/formatting";
import { isTerminalStage } from "@/lib/genlayer/transaction-status";
import { ConsensusRibbon } from "@/components/signature/consensus-ribbon";

export function TransactionDrawer({ transaction, onClose }: { transaction: TransactionState | null; onClose: () => void }) {
  if (!transaction) return null;
  const terminal = isTerminalStage(transaction.stage) || transaction.stage === "FAILED";
  return <aside className="fixed inset-x-0 bottom-0 z-50 border-t-2 border-carbon bg-archive-paper shadow-[0_-16px_50px_rgba(17,20,22,.16)]" aria-live="polite" aria-label="GenLayer transaction status"><div className="mx-auto max-w-[1600px] px-4 py-4 sm:px-6 lg:px-10"><div className="flex items-start justify-between gap-4"><div><p className="eyebrow">GenLayer transaction / {transaction.operation.replaceAll("_", " ")}</p><h2 className="mt-1 font-serif text-2xl">{CONSENSUS_STAGE_LABELS[transaction.stage]}</h2></div><button className="icon-button disabled:cursor-not-allowed disabled:opacity-30" onClick={onClose} disabled={!terminal} aria-label={terminal ? "Close transaction drawer" : "Transaction is still processing"}><X className="size-4" /></button></div><p className="mt-2 max-w-3xl text-sm text-muted-carbon">{transaction.explanation}</p>{transaction.error ? <p className="mt-2 text-sm text-rejected">{transaction.error}</p> : null}<div className="mt-4"><ConsensusRibbon stage={transaction.stage} /></div><div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[10px] uppercase tracking-wide text-muted-carbon"><span>{shortenTxHash(transaction.transactionHash)}</span><span>Updated {formatDateTime(transaction.updatedAt)}</span>{transaction.explorerUrl ? <a className="inline-flex items-center gap-1 text-evidence hover:underline" href={transaction.explorerUrl} target="_blank" rel="noreferrer">StudioNet explorer <ExternalLink className="size-3" /></a> : null}{!terminal ? <span className="text-provisional">Do not close this page while wallet confirmation is active.</span> : null}</div></div></aside>;
}

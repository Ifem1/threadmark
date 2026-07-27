import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Thread } from "@/types/domain";
import { formatCredits, formatDate, shortenAddress } from "@/lib/formatting";
import { SOURCE_TYPE_LABELS, THREAD_CATEGORY_LABELS } from "@/types/domain";

export function ThreadRow({ thread, dense = false }: { thread: Thread; dense?: boolean }) {
  return (
    <article className={`group grid gap-5 border-b py-6 md:grid-cols-[minmax(0,1fr)_14rem] ${dense ? "py-4" : "md:py-8"}`}>
      <div>
        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-wide text-muted-carbon">
          <span>{THREAD_CATEGORY_LABELS[thread.category] ?? thread.category}</span><span>/</span><span>{thread.status}</span>
        </div>
        <h2 className={`mt-2 font-serif leading-tight ${dense ? "text-2xl" : "text-3xl"}`}><Link className="hover:text-vermilion" href={`/threads/${thread.id}`}>{thread.title} <ArrowUpRight className="inline size-4 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" /></Link></h2>
        <p className="mt-3 max-w-3xl font-serif text-lg leading-7 text-muted-carbon">{thread.researchQuestion}</p>
        {!dense ? <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 font-mono text-[10px] uppercase tracking-wide text-muted-carbon">{thread.acceptedSourceTypes.map((type) => <span key={type}>{SOURCE_TYPE_LABELS[type]}</span>)}</div> : null}
      </div>
      <dl className="grid grid-cols-2 gap-px self-start bg-rule text-xs">
        <div className="bg-archive-paper p-3"><dt className="meta-label">Marks</dt><dd className="mt-1 font-mono text-lg">{thread.acceptedMarkCount}</dd></div>
        <div className="bg-archive-paper p-3"><dt className="meta-label">Findings</dt><dd className="mt-1 font-mono text-lg">{thread.openFindingCount}</dd></div>
        <div className="bg-archive-paper p-3"><dt className="meta-label">Reward</dt><dd className="mt-1 font-mono">{formatCredits(thread.rewardCredits)}</dd></div>
        <div className="bg-archive-paper p-3"><dt className="meta-label">Freshness</dt><dd className="mt-1 font-mono">{thread.freshnessCutoff || "No cutoff"}</dd></div>
        <div className="col-span-2 bg-archive-paper p-3"><dt className="meta-label">Curator</dt><dd className="mt-1 font-mono text-[11px]">{shortenAddress(thread.curatorAddress)}{thread.createdAt ? ` · ${formatDate(thread.createdAt)}` : ""}</dd></div>
      </dl>
    </article>
  );
}

import Link from "next/link";
import type { Finding } from "@/types/domain";
import { formatCredits, formatDate, shortenAddress } from "@/lib/formatting";
import { ContributorSeal } from "./contributor-seal";
import { SourceBadge } from "./source-badge";
import { VerdictStamp } from "./verdict-stamp";

export function KnowledgeMarkCard({ mark, threadTitle }: { mark: Finding; threadTitle?: string }) {
  return (
    <article className="grid gap-5 border-b py-7 lg:grid-cols-[8rem_minmax(0,1fr)_12rem]">
      <div><VerdictStamp verdict={mark.verdict ?? "ACCEPTED"} /><p className="mt-3 font-mono text-[10px] uppercase text-muted-carbon">{formatDate(mark.publicationDate)}</p></div>
      <div>
        {threadTitle ? <Link href={`/threads/${mark.threadId}`} className="eyebrow hover:text-vermilion">{threadTitle}</Link> : <p className="eyebrow">{mark.threadId}</p>}
        <h3 className="mt-2 font-serif text-2xl leading-tight"><Link className="hover:text-vermilion" href={`/knowledge/${mark.id}`}>{mark.sourceTitle}</Link></h3>
        <div className="mt-2"><SourceBadge type={mark.sourceType} domain={mark.sourceDomain} href={mark.sourceUrl} /></div>
        <p className="mt-4 font-serif text-lg leading-7 text-muted-carbon">{mark.contributorSummary}</p>
        <div className="mt-5 flex flex-wrap items-center gap-4"><ContributorSeal address={mark.contributorAddress} /><span className="font-mono text-[11px] text-muted-carbon">{shortenAddress(mark.contributorAddress, 6)}</span></div>
      </div>
      <dl className="border-l pl-4">
        <div className="border-b pb-3"><dt className="meta-label">Novelty</dt><dd className="mt-1 font-mono text-3xl">{mark.noveltyScore ?? "–"}</dd></div>
        <div className="py-3"><dt className="meta-label">Reward</dt><dd className="mt-1 font-mono text-verified">{formatCredits(mark.rewardCredits ?? 0)}</dd></div>
        <Link className="text-link font-mono text-[11px] uppercase" href={`/knowledge/${mark.id}`}>Open provenance →</Link>
      </dl>
    </article>
  );
}

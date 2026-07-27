import Link from "next/link";
import type { Finding } from "@/types/domain";
import { formatDateTime } from "@/lib/formatting";
import { SourceBadge } from "./source-badge";
import { VerdictStamp } from "./verdict-stamp";

export function FindingCard({ finding }: { finding: Finding }) {
  return <article className="grid gap-4 border-b py-5 sm:grid-cols-[1fr_auto] sm:items-start"><div><div className="mb-2 flex flex-wrap items-center gap-3"><VerdictStamp verdict={finding.verdict!} /><span className="font-mono text-[10px] uppercase text-muted-carbon">{formatDateTime(finding.submittedAt)}</span></div><h3 className="font-serif text-xl"><Link href={`/findings/${finding.id}`} className="hover:text-vermilion">{finding.sourceTitle}</Link></h3><p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-carbon">{finding.contributorSummary}</p><div className="mt-3"><SourceBadge type={finding.sourceType} domain={finding.sourceDomain} href={finding.sourceUrl} /></div></div><Link href={`/findings/${finding.id}`} className="text-link font-mono text-[11px] uppercase">Inspect adjudication →</Link></article>;
}

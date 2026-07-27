import type { Finding } from "@/types/domain";
import { formatCredits, formatDate, formatDateTime, shortenAddress, shortenTxHash } from "@/lib/formatting";
import { SourceBadge } from "./source-badge";

export function EvidenceRail({ finding }: { finding: Finding }) {
  return <aside className="border-t lg:border-l lg:border-t-0 lg:pl-6" aria-label="Evidence and provenance metadata"><h2 className="eyebrow py-4">Evidence rail</h2><dl className="space-y-0 border-t">{[
    ["Source", <SourceBadge key="source" type={finding.sourceType} domain={finding.sourceDomain} href={finding.sourceUrl} />],
    ["Published", formatDate(finding.publicationDate)],
    ["Submitted", formatDateTime(finding.submittedAt)],
    ["Scout", shortenAddress(finding.contributorAddress, 6)],
    ["Thread", finding.threadId],
    ["Reward", formatCredits(finding.rewardCredits ?? 0)],
    ["Transaction", finding.transactionHash ? shortenTxHash(finding.transactionHash) : "Resolved from finalized contract state"],
  ].map(([label, value]) => <div key={String(label)} className="border-b py-3"><dt className="meta-label">{label}</dt><dd className="mt-1 break-words font-mono text-xs">{value}</dd></div>)}</dl></aside>;
}

import { ExternalLink } from "lucide-react";
import type { SourceType } from "@/types/domain";
import { SOURCE_TYPE_LABELS } from "@/types/domain";

export function SourceBadge({ type, domain, href }: { type: SourceType; domain: string; href?: string }) {
  const content = <><span>{SOURCE_TYPE_LABELS[type]}</span><span className="text-muted-carbon">/</span><span className="truncate">{domain}</span>{href ? <ExternalLink className="size-3" aria-hidden="true" /> : null}</>;
  return href ? <a className="inline-flex max-w-full items-center gap-1.5 font-mono text-[10px] uppercase tracking-wide text-evidence hover:underline" href={href} target="_blank" rel="noreferrer">{content}<span className="sr-only"> (opens in a new tab)</span></a> : <span className="inline-flex max-w-full items-center gap-1.5 font-mono text-[10px] uppercase tracking-wide text-evidence">{content}</span>;
}

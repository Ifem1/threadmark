"use client";

import { useQuery } from "@tanstack/react-query";
import { knowledgeAdapter } from "@/lib/adapters";
import { PageHeader } from "@/components/ui/page-header";
import { KnowledgeMarkCard } from "@/components/signature/knowledge-mark-card";
import { EmptyResearchState, FailureExplanation, LoadingState } from "@/components/ui/states";

export default function KnowledgePage() {
  const query = useQuery({ queryKey: ["knowledge-marks",1,50], queryFn: () => knowledgeAdapter.getKnowledgeMarks({page:1,pageSize:50}), retry:false });
  return <><PageHeader eyebrow="Finalized knowledge" title="The accepted record" description="Every entry on this page is read from the contract’s latest finalized state. Acceptance records validator judgment and provenance; it does not make a source infallible." />{query.isLoading ? <div className="py-10"><LoadingState /></div> : query.error ? <div className="py-10"><FailureExplanation error={query.error} /></div> : query.data?.items.length ? <section>{query.data.items.map((mark) => <KnowledgeMarkCard key={mark.id} mark={mark} />)}</section> : <EmptyResearchState title="No accepted marks yet" detail="The contract has no finalized accepted findings. Rejected findings remain auditable on their finding pages and never appear as knowledge marks." actionHref="/submit" actionLabel="Open research docket" />}</>;
}

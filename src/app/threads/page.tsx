"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { LayoutList, Rows3 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { knowledgeAdapter } from "@/lib/adapters";
import { THREAD_CATEGORY_LABELS } from "@/types/domain";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyResearchState, FailureExplanation, LoadingState } from "@/components/ui/states";
import { ThreadRow } from "@/components/signature/thread-row";

export default function ThreadsPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [sort, setSort] = useState("ACTIVITY");
  const [dense, setDense] = useState(false);
  useEffect(() => { setSearch(new URLSearchParams(window.location.search).get("search") ?? ""); }, []);
  const query = useQuery({ queryKey: ["threads", 1, 50], queryFn: () => knowledgeAdapter.getThreads({ page: 1, pageSize: 50 }), retry: false });
  const items = useMemo(() => {
    const output = [...(query.data?.items ?? [])].filter((thread) => {
      const haystack = `${thread.title} ${thread.researchQuestion}`.toLowerCase();
      return haystack.includes(search.toLowerCase()) && (category === "ALL" || thread.category === category) && (status === "ALL" || thread.status === status);
    });
    output.sort((a,b) => sort === "REWARD" ? b.rewardCredits-a.rewardCredits : sort === "NEWEST" ? b.createdAt.localeCompare(a.createdAt) : sort === "KNOWLEDGE" ? b.acceptedMarkCount-a.acceptedMarkCount : b.activityPulse-a.activityPulse);
    return output;
  }, [query.data, search, category, status, sort]);
  return <><PageHeader eyebrow="Research catalogue" title="Threads and active briefs" description="Curators define bounded research questions and evidence requirements. Acceptance remains exclusively in GenLayer’s validator-adjudicated contract path." actions={<><Link href="/threads/new" className="button-secondary">Create thread</Link><Link href="/submit" className="button-primary inline-flex">Submit evidence</Link></>} /><section className="grid gap-3 border-b py-5 md:grid-cols-[minmax(0,1fr)_repeat(3,auto)_auto]"><label><span className="sr-only">Search threads</span><input className="field" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title or research question" /></label><select className="field" aria-label="Category" value={category} onChange={(event) => setCategory(event.target.value)}><option value="ALL">All categories</option>{Object.entries(THREAD_CATEGORY_LABELS).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select><select className="field" aria-label="Status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="ALL">All status</option><option value="OPEN">Open</option><option value="CLOSED">Closed</option></select><select className="field" aria-label="Sort threads" value={sort} onChange={(event) => setSort(event.target.value)}><option value="ACTIVITY">Activity</option><option value="REWARD">Reward</option><option value="NEWEST">Newest</option><option value="KNOWLEDGE">Knowledge count</option></select><button className="icon-button" onClick={() => setDense((value) => !value)} aria-label={dense ? "Use comfortable rows" : "Use dense rows"}>{dense ? <Rows3 className="size-4" /> : <LayoutList className="size-4" />}</button></section>{query.isLoading ? <div className="py-10"><LoadingState /></div> : query.error ? <div className="py-10"><FailureExplanation error={query.error} /></div> : items.length ? <section>{items.map((thread) => <ThreadRow key={thread.id} thread={thread} dense={dense} />)}</section> : <EmptyResearchState title="No matching threads" detail="No finalized thread matches these filters. Adjust the catalogue filters or create a new bounded research brief." actionHref="/threads/new" actionLabel="Create thread" />}</>;
}

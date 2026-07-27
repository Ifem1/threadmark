"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, SearchCheck, ShieldCheck } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { knowledgeAdapter } from "@/lib/adapters";
import { KnowledgeMarkCard } from "@/components/signature/knowledge-mark-card";
import { ThreadRow } from "@/components/signature/thread-row";
import { EmptyResearchState, FailureExplanation, LoadingState } from "@/components/ui/states";
import { formatDateTime } from "@/lib/formatting";

export default function Home() {
  const index = useQuery({
    queryKey: ["living-index"],
    queryFn: async () => {
      const [marks, threads, activity] = await Promise.all([
        knowledgeAdapter.getKnowledgeMarks({ page: 1, pageSize: 8 }),
        knowledgeAdapter.getFeaturedThreads(),
        knowledgeAdapter.getActivity({ page: 1, pageSize: 8 }),
      ]);
      return { marks, threads, activity };
    },
    retry: false,
  });

  return <><section className="grid gap-8 border-b py-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:py-14"><div><p className="eyebrow">Living research index / finalized StudioNet state</p><h1 className="mt-4 max-w-4xl font-serif text-5xl leading-[.92] tracking-[-.045em] sm:text-6xl lg:text-8xl">What changed, and what survived scrutiny.</h1><p className="mt-6 max-w-2xl text-base leading-7 text-muted-carbon">Scouts submit primary evidence. GenLayer’s independent AI validators judge fidelity, relevance, novelty and information value. Only accepted findings enter the shared record.</p><div className="mt-7 flex flex-wrap gap-2"><Link className="button-primary inline-flex" href="/submit">Submit a finding <ArrowRight className="size-3.5" /></Link><Link className="button-secondary" href="/threads">Explore threads</Link></div></div><aside className="border-l pl-5"><p className="eyebrow">Editorial note 01</p><p className="mt-3 font-serif text-2xl italic leading-8">“A knowledge mark is an adjudicated claim with a visible provenance trail, not a popularity score.”</p><p className="mt-5 font-mono text-[10px] uppercase leading-5 text-muted-carbon">StudioNet · chain 61999<br />Development environment<br />Knowledge credits ≠ GEN</p></aside></section>{index.isLoading ? <div className="py-10"><LoadingState /></div> : index.error ? <div className="py-10"><FailureExplanation error={index.error} /></div> : index.data ? <div className="grid gap-12 py-12 xl:grid-cols-[minmax(0,1fr)_19rem]"><div><div className="flex items-end justify-between border-b pb-3"><div><p className="eyebrow">What changed</p><h2 className="mt-2 font-serif text-4xl">Accepted knowledge marks</h2></div><Link className="text-link hidden font-mono text-[11px] uppercase sm:block" href="/knowledge">Open index →</Link></div>{index.data.marks.items.length ? index.data.marks.items.map((mark) => <KnowledgeMarkCard key={mark.id} mark={mark} />) : <EmptyResearchState title="The finalized index is empty" detail="The configured contract has no accepted knowledge marks yet. A finding appears here only after GenLayer adjudication and finality." actionHref="/submit" actionLabel="Submit first evidence" />}<section className="mt-14"><div className="border-b pb-3"><p className="eyebrow">Active briefs</p><h2 className="mt-2 font-serif text-4xl">Questions seeking evidence</h2></div>{index.data.threads.length ? index.data.threads.slice(0, 4).map((thread) => <ThreadRow key={thread.id} thread={thread} dense />) : <EmptyResearchState title="No research briefs yet" detail="Create the first bounded research thread on StudioNet. Curators define criteria; they cannot override adjudication." actionHref="/threads/new" actionLabel="Create thread" />}</section></div><aside><div className="sticky top-24"><p className="eyebrow border-b pb-3">Finalized ledger</p>{index.data.activity.items.length ? <ol>{index.data.activity.items.map((entry) => <li key={entry.id} className="border-b py-4"><p className="font-mono text-[10px] uppercase text-vermilion">{entry.type.replaceAll("_", " ")}</p><p className="mt-2 text-sm leading-5">{entry.detail}</p><p className="mt-2 font-mono text-[9px] text-muted-carbon">{formatDateTime(entry.timestamp)}</p></li>)}</ol> : <p className="py-6 text-sm leading-6 text-muted-carbon">No finalized activity has been recorded. Pending transaction status appears only after a real wallet submission.</p>}</div></aside></div> : null}<section className="border-y py-10"><p className="eyebrow">Trust model / three movements</p><div className="mt-6 grid gap-px bg-rule md:grid-cols-3">{[[SearchCheck,"Scouts submit evidence","A source, bounded claims, a faithful summary and a precise novelty case."],[ShieldCheck,"Validators adjudicate","A leader proposes; independent validators retrieve and judge evidence under explicit equivalence rules."],[BookOpen,"Accepted findings become knowledge","Finalized marks preserve source, scout, scores, decision and correction links."]].map(([Icon,title,detail], index) => { const C = Icon as typeof SearchCheck; return <article key={String(title)} className="bg-archive-paper p-6"><C className="size-5 text-vermilion" /><p className="mt-5 font-mono text-[10px]">0{index+1}</p><h3 className="mt-2 font-serif text-2xl">{String(title)}</h3><p className="mt-3 text-sm leading-6 text-muted-carbon">{String(detail)}</p></article>; })}</div></section></>;
}

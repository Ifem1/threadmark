"use client";

import Link from "next/link";
import { Copy, ExternalLink } from "lucide-react";
import type { Finding } from "@/types/domain";
import { VERDICT_REASONS } from "@/types/domain";
import { ConsensusRibbon } from "./consensus-ribbon";
import { ContributorSeal } from "./contributor-seal";
import { EvidenceRail } from "./evidence-rail";
import { ProvenanceTrail } from "./provenance-trail";
import { RewardReceipt } from "./reward-receipt";
import { ScoreLedger } from "./score-ledger";
import { VerdictStamp } from "./verdict-stamp";

export function FindingRecordView({ finding, knowledge = false }: { finding: Finding; knowledge?: boolean }) {
  const accepted = finding.verdict === "ACCEPTED";
  return <>
    <section className="grid gap-8 border-b py-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div><div className="flex flex-wrap items-center gap-4"><VerdictStamp verdict={finding.verdict!} /><span className="eyebrow">{finding.id} / {knowledge ? "knowledge mark" : "finding"}</span></div><h1 className="mt-5 max-w-4xl font-serif text-4xl leading-tight sm:text-6xl">{finding.sourceTitle}</h1><p className="mt-6 max-w-3xl font-serif text-2xl leading-9 text-muted-carbon">{finding.contributorSummary}</p><div className="mt-7 flex flex-wrap gap-2"><a className="button-primary inline-flex" href={finding.sourceUrl} target="_blank" rel="noreferrer">Open source <ExternalLink className="size-3.5" /></a>{accepted ? <Link className="button-secondary" href={`/submit?thread=${finding.threadId}&correct=${finding.id}`}>Submit correction</Link> : null}<Link className="button-secondary" href={`/threads/${finding.threadId}`}>Return to thread</Link><button className="button-secondary" onClick={() => void navigator.clipboard.writeText(window.location.href)}><Copy className="size-3.5" />Copy reference</button></div></div>
      <EvidenceRail finding={finding} />
    </section>
    <section className="py-8"><p className="eyebrow mb-3">Consensus path</p><ConsensusRibbon stage={finding.consensusStage} /></section>
    <section className="grid gap-8 border-y py-8 lg:grid-cols-[minmax(0,1fr)_20rem]"><div><h2 className="eyebrow">Atomic claims</h2><ol className="mt-4 space-y-3">{finding.keyClaims.map((claim,index) => <li key={claim} className="grid grid-cols-[2rem_1fr] border-b pb-3"><span className="font-mono text-xs text-vermilion">0{index+1}</span><span className="font-serif text-xl">{claim}</span></li>)}</ol><h2 className="eyebrow mt-8">Why the scout says this is new</h2><p className="mt-3 text-sm leading-7">{finding.whyItIsNew}</p></div><div><h2 className="eyebrow">Scout</h2><div className="mt-3"><ContributorSeal address={finding.contributorAddress} /></div>{accepted ? <div className="mt-8"><RewardReceipt credits={finding.rewardCredits ?? 0} /></div> : null}</div></section>
    <section className="py-8"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="eyebrow">Adjudication</p><h2 className="mt-2 font-serif text-3xl">Validator judgment</h2></div><VerdictStamp verdict={finding.verdict!} /></div><p className="mt-5 max-w-4xl text-base leading-7">{finding.adjudicationReason || VERDICT_REASONS[finding.verdict!]}</p><div className="mt-6"><ScoreLedger finding={finding} /></div></section>
    <section className="pb-8"><p className="eyebrow mb-3">Provenance trail</p><ProvenanceTrail finding={finding} /></section>
  </>;
}

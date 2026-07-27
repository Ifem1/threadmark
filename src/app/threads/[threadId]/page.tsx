"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { knowledgeAdapter } from "@/lib/adapters";
import { SOURCE_TYPE_LABELS, THREAD_CATEGORY_LABELS } from "@/types/domain";
import { formatCredits, formatDate, shortenAddress } from "@/lib/formatting";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyResearchState, EntityNotFound, FailureExplanation, LoadingState } from "@/components/ui/states";
import { FindingCard } from "@/components/signature/finding-card";
import { KnowledgeMarkCard } from "@/components/signature/knowledge-mark-card";

const tabs = ["TIMELINE", "MAP", "QUEUE"] as const;
type Tab = typeof tabs[number];

export default function ThreadDetailPage() {
  const { threadId } = useParams<{ threadId: string }>();
  const [tab, setTab] = useState<Tab>("TIMELINE");
  const query = useQuery({
    queryKey: ["thread-detail", threadId],
    queryFn: async () => ({
      thread: await knowledgeAdapter.getThread(threadId),
      findings: await knowledgeAdapter.getThreadFindings(threadId),
    }),
    retry: false,
  });
  const accepted = useMemo(() => query.data?.findings.filter((finding) => finding.status === "ACCEPTED") ?? [], [query.data]);
  const rejected = useMemo(() => query.data?.findings.filter((finding) => finding.status !== "ACCEPTED") ?? [], [query.data]);
  const foundational = useMemo(() => accepted.filter((mark) => mark.submissionKind === "FINDING"), [accepted]);
  const corrections = useMemo(() => accepted.filter((mark) => mark.submissionKind === "CORRECTION"), [accepted]);

  if (query.isLoading) return <div className="py-12"><LoadingState label="Reading finalized thread state" /></div>;
  if (query.error) return <div className="py-12"><FailureExplanation error={query.error} /></div>;
  if (!query.data?.thread) return <div className="py-12"><EntityNotFound entity="Thread" href="/threads" label="Return to catalogue" /></div>;
  const thread = query.data.thread;

  return (
    <>
      <PageHeader
        eyebrow={`THR-${thread.id} / ${THREAD_CATEGORY_LABELS[thread.category] ?? thread.category}`}
        title={thread.title}
        description={thread.researchQuestion}
        actions={
          <Link className="button-primary inline-flex" href={`/submit?thread=${thread.id}`}>
            Submit to this brief
          </Link>
        }
      />
      <section className="grid gap-8 border-b py-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div>
          <p className="eyebrow">Research brief</p>
          <p className="mt-3 max-w-3xl font-serif text-2xl leading-9">{thread.description}</p>
        </div>
        <dl className="border-t">
          {[
            ["Status", thread.status],
            ["Freshness cutoff", thread.freshnessCutoff || "No cutoff"],
            ["Reward per accepted mark", formatCredits(thread.rewardCredits)],
            ["Accepted marks", thread.acceptedMarkCount],
            ["Total findings", thread.openFindingCount],
            ["Corrections submitted", thread.correctionCount],
            ["Curator", shortenAddress(thread.curatorAddress, 6)],
            ...(thread.createdAt ? [["Created", formatDate(thread.createdAt)]] : []),
          ].map(([label, value]) => (
            <div className="flex justify-between gap-4 border-b py-3" key={String(label)}>
              <dt className="meta-label">{label}</dt>
              <dd className="text-right font-mono text-xs">{value}</dd>
            </div>
          ))}
          <div className="border-b py-3">
            <dt className="meta-label">Accepted sources</dt>
            <dd className="mt-2 flex flex-wrap gap-2">
              {thread.acceptedSourceTypes.map((type) => (
                <span className="border px-2 py-1 font-mono text-[9px] uppercase" key={type}>
                  {SOURCE_TYPE_LABELS[type]}
                </span>
              ))}
            </dd>
          </div>
        </dl>
      </section>
      <nav className="flex gap-0 overflow-x-auto border-b" aria-label="Thread views">
        {tabs.map((item) => (
          <button
            className={`min-w-max border-r px-5 py-4 font-mono text-[10px] uppercase tracking-wide ${tab === item ? "bg-carbon text-archive-paper" : ""}`}
            key={item}
            onClick={() => setTab(item)}
          >
            {item === "TIMELINE" ? "Knowledge timeline" : item === "MAP" ? "Knowledge map" : "Adjudication record"}
          </button>
        ))}
      </nav>
      {tab === "TIMELINE" ? (
        <section>
          {accepted.length ? (
            accepted.map((mark) => <KnowledgeMarkCard key={mark.id} mark={mark} threadTitle={thread.title} />)
          ) : (
            <EmptyResearchState
              title="No accepted knowledge yet"
              detail="This brief has no finalized accepted marks. Submit evidence that meets its source and freshness requirements."
              actionHref={`/submit?thread=${thread.id}`}
              actionLabel="Submit evidence"
            />
          )}
        </section>
      ) : null}
      {tab === "MAP" ? (
        <section className="py-8">
          <div className="grid gap-px bg-rule md:grid-cols-2">
            {[
              ["Findings", foundational],
              ["Corrections", corrections],
            ].map(([label, group]) => (
              <div className="min-h-48 bg-archive-paper p-5" key={String(label)}>
                <h2 className="eyebrow">{String(label)}</h2>
                {(group as typeof accepted).length ? (
                  <ul className="mt-4 space-y-4">
                    {(group as typeof accepted).map((mark) => (
                      <li key={mark.id}>
                        <Link className="font-serif text-lg hover:text-vermilion" href={`/knowledge/${mark.id}`}>
                          {mark.sourceTitle}
                        </Link>
                        <p className="mt-1 font-mono text-[9px] text-muted-carbon">FND-{mark.id}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-sm leading-6 text-muted-carbon">No finalized marks in this group.</p>
                )}
              </div>
            ))}
          </div>
        </section>
      ) : null}
      {tab === "QUEUE" ? (
        <section>
          {rejected.length ? (
            rejected.map((finding) => <FindingCard finding={finding} key={finding.id} />)
          ) : (
            <EmptyResearchState
              title="No rejected findings in finalized state"
              detail="The contract's finalized record contains no rejected submissions for this thread. Live status for your own pending write appears in the transaction drawer."
            />
          )}
        </section>
      ) : null}
    </>
  );
}

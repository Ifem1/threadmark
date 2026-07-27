"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { knowledgeAdapter } from "@/lib/adapters";
import { FindingRecordView } from "@/components/signature/finding-record";
import { EntityNotFound, FailureExplanation, LoadingState } from "@/components/ui/states";

export default function FindingPage() { const { findingId }=useParams<{findingId:string}>(); const query=useQuery({queryKey:["finding",findingId],queryFn:()=>knowledgeAdapter.getFinding(findingId),retry:false}); if(query.isLoading)return <div className="py-12"><LoadingState label="Reading finalized adjudication" /></div>; if(query.error)return <div className="py-12"><FailureExplanation error={query.error} /></div>; if(!query.data)return <div className="py-12"><EntityNotFound entity="Finding" href="/activity" label="Open activity ledger" /></div>; return <FindingRecordView finding={query.data} />; }

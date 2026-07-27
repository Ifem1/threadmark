"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { knowledgeAdapter } from "@/lib/adapters";
import { FindingRecordView } from "@/components/signature/finding-record";
import { EntityNotFound, FailureExplanation, LoadingState } from "@/components/ui/states";

export default function KnowledgeMarkPage() { const { markId }=useParams<{markId:string}>(); const query=useQuery({queryKey:["knowledge-mark",markId],queryFn:()=>knowledgeAdapter.getKnowledgeMark(markId),retry:false}); if(query.isLoading)return <div className="py-12"><LoadingState label="Reading finalized knowledge mark" /></div>; if(query.error)return <div className="py-12"><FailureExplanation error={query.error} /></div>; if(!query.data)return <div className="py-12"><EntityNotFound entity="Knowledge mark" href="/knowledge" label="Return to accepted record" /></div>; return <FindingRecordView finding={query.data} knowledge />; }

"use client";
import { FailureExplanation } from "@/components/ui/states";
export default function ErrorPage({error,reset}:{error:Error&{digest?:string};reset:()=>void}){return <div className="py-12"><FailureExplanation error={error}/><button className="button-secondary mt-5" onClick={reset}>Retry finalized read</button></div>}

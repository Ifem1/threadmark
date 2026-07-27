import { CreateThreadForm } from "@/components/forms/create-thread-form";
import { PageHeader } from "@/components/ui/page-header";

export default function NewThreadPage() { return <><PageHeader eyebrow="Curator docket" title="Open a bounded research thread" description="Define the question, evidence boundaries, freshness window and deterministic knowledge-credit reward. Adjudication remains with GenLayer validators." /><section className="py-8"><CreateThreadForm /></section></>; }

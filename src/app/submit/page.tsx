import { PageHeader } from "@/components/ui/page-header";
import { ResearchDocket } from "@/components/forms/research-docket";

export default function SubmitPage() { return <><PageHeader eyebrow="Research docket" title="Submit evidence for adjudication" description="A wallet write starts a real GenLayer transaction. The source and contributor claims are evaluated through leader-and-validator consensus before any knowledge credits are awarded." /><section className="py-8"><ResearchDocket /></section></>; }

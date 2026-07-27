import Link from "next/link";
import { AlertTriangle, Archive, LoaderCircle } from "lucide-react";

export function LoadingState({ label = "Reading finalized GenLayer state" }: { label?: string }) {
  return (
    <div className="flex min-h-52 items-center justify-center border-y" role="status">
      <LoaderCircle className="mr-3 size-4 animate-spin" aria-hidden="true" />
      <span className="font-mono text-xs uppercase tracking-[0.12em]">{label}</span>
    </div>
  );
}

export function EmptyResearchState({ title, detail, actionHref, actionLabel }: {
  title: string;
  detail: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <section className="border-y py-14 text-center">
      <Archive className="mx-auto size-6 text-muted-carbon" aria-hidden="true" />
      <h2 className="mt-4 font-serif text-2xl">{title}</h2>
      <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-muted-carbon">{detail}</p>
      {actionHref && actionLabel ? <Link className="button-primary mt-6 inline-flex" href={actionHref}>{actionLabel}</Link> : null}
    </section>
  );
}

export function FailureExplanation({ error, title = "The finalized record could not be read" }: { error: unknown; title?: string }) {
  const message = error instanceof Error ? error.message : "An unknown GenLayer read error occurred.";
  return (
    <section className="border-y border-rejected py-10" role="alert">
      <div className="flex items-start gap-4">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-rejected" aria-hidden="true" />
        <div>
          <h2 className="font-serif text-2xl">{title}</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-carbon">{message}</p>
          <p className="mt-3 font-mono text-[11px] uppercase tracking-wide text-rejected">No fixture data has been substituted.</p>
        </div>
      </div>
    </section>
  );
}

export function EntityNotFound({ entity, href, label }: { entity: string; href: string; label: string }) {
  return <EmptyResearchState title={`${entity} not found`} detail={`No finalized ${entity.toLowerCase()} with this identifier exists in the configured Threadmark contract.`} actionHref={href} actionLabel={label} />;
}

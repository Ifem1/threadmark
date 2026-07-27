"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Plus,
  Trash2,
} from "lucide-react";
import { knowledgeAdapter } from "@/lib/adapters";
import {
  submitFindingSchema,
  type SubmitFindingFormValues,
} from "@/lib/validation/finding";
import { SOURCE_TYPE_LABELS } from "@/types/domain";
import { formatCredits } from "@/lib/formatting";
import { useTrackedTransaction } from "@/components/transaction/transaction-context";
import {
  EmptyResearchState,
  FailureExplanation,
  LoadingState,
} from "@/components/ui/states";

const stages = ["Choose thread", "Add evidence", "Write finding", "Review"];

export function ResearchDocket() {
  const [stage, setStage] = useState(0);
  const [correctionId, setCorrectionId] = useState("");
  const { track } = useTrackedTransaction();
  const threads = useQuery({
    queryKey: ["docket-threads"],
    queryFn: () => knowledgeAdapter.getThreads({ page: 1, pageSize: 50 }),
    retry: false,
  });
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<SubmitFindingFormValues>({
    resolver: zodResolver(submitFindingSchema),
    defaultValues: {
      threadId: "",
      sourceUrl: "",
      sourceTitle: "",
      publicationDate: "",
      sourceType: "OFFICIAL_ANNOUNCEMENT",
      contributorSummary: "",
      keyClaims: [""],
      whyItIsNew: "",
    },
  });
  const values = watch();
  const selectedThread = useMemo(
    () => threads.data?.items.find((thread) => thread.id === values.threadId),
    [threads.data, values.threadId],
  );
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("thread");
    if (id) setValue("threadId", id);
    setCorrectionId(params.get("correct") ?? "");
  }, [setValue]);
  useEffect(() => {
    if (
      selectedThread &&
      !selectedThread.acceptedSourceTypes.includes(values.sourceType)
    ) {
      setValue("sourceType", selectedThread.acceptedSourceTypes[0], {
        shouldValidate: true,
      });
    }
  }, [selectedThread, setValue, values.sourceType]);

  const next = async () => {
    const fields: Array<Array<keyof SubmitFindingFormValues>> = [
      ["threadId"],
      ["sourceUrl", "sourceTitle", "publicationDate", "sourceType"],
      ["contributorSummary", "keyClaims", "whyItIsNew"],
    ];
    if (stage < 3) {
      const valid = await trigger(fields[stage]);
      if (!valid) return;
      if (stage === 2 && selectedThread) {
        const length = values.contributorSummary.length;
        if (
          length < selectedThread.minimumSummaryLength ||
          length > selectedThread.maximumSummaryLength
        ) {
          setError("contributorSummary", {
            message: `This brief requires ${selectedThread.minimumSummaryLength}–${selectedThread.maximumSummaryLength} characters.`,
          });
          return;
        }
      }
      setStage((current) => current + 1);
    }
  };
  const submit = handleSubmit(async (input) => {
    const transaction = correctionId
      ? await knowledgeAdapter.submitCorrection({
          ...input,
          supersedesMarkId: correctionId,
        })
      : await knowledgeAdapter.submitFinding(input);
    track(transaction);
  });
  const claims = values.keyClaims;
  if (threads.isLoading)
    return <LoadingState label="Reading open research briefs" />;
  if (threads.error) return <FailureExplanation error={threads.error} />;
  if (!threads.data?.items.length)
    return (
      <EmptyResearchState
        title="No research thread can receive evidence"
        detail="Create a finalized open thread before submitting a finding."
        actionHref="/threads/new"
        actionLabel="Create thread"
      />
    );

  return (
    <form
      onSubmit={submit}
      className="grid gap-8 lg:grid-cols-[13rem_minmax(0,1fr)_18rem]"
    >
      <ol className="border-t">
        {stages.map((label, index) => (
          <li
            className={`border-b py-4 font-mono text-[10px] uppercase tracking-wide ${index === stage ? "text-vermilion" : "text-muted-carbon"}`}
            key={label}
          >
            <span className="mr-3">0{index + 1}</span>
            {label}
            {index < stage ? <Check className="ml-2 inline size-3" /> : null}
          </li>
        ))}
      </ol>
      <div className="min-w-0">
        {stage === 0 ? (
          <section>
            <h2 className="font-serif text-3xl">Choose a research brief</h2>
            <p className="mt-2 text-sm text-muted-carbon">
              Evidence is judged against the selected thread’s exact criteria.
            </p>
            <label className="mt-6 block">
              <span className="field-label">Thread</span>
              <select className="field" {...register("threadId")}>
                <option value="">Select a thread</option>
                {threads.data.items
                  .filter((thread) => thread.status === "OPEN")
                  .map((thread) => (
                    <option value={thread.id} key={thread.id}>
                      {thread.title}
                    </option>
                  ))}
              </select>
              {errors.threadId ? (
                <p className="field-error">{errors.threadId.message}</p>
              ) : null}
            </label>
            {selectedThread ? (
              <div className="mt-6 border-l-2 border-evidence pl-4">
                <p className="eyebrow">Research question</p>
                <p className="mt-2 font-serif text-xl">
                  {selectedThread.researchQuestion}
                </p>
                <p className="mt-3 font-mono text-[10px] text-muted-carbon">
                  {selectedThread.freshnessCutoff
                    ? `Freshness cutoff ${selectedThread.freshnessCutoff}`
                    : "No freshness cutoff"}{" "}
                  · summary {selectedThread.minimumSummaryLength}–
                  {selectedThread.maximumSummaryLength} chars
                </p>
              </div>
            ) : null}
          </section>
        ) : null}
        {stage === 1 ? (
          <section>
            <h2 className="font-serif text-3xl">Add primary evidence</h2>
            <p className="mt-2 text-sm text-muted-carbon">
              Threadmark does not pre-verify this page in the browser.
              Validators retrieve it independently during adjudication.
            </p>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <label className="sm:col-span-2">
                <span className="field-label">Source URL</span>
                <input
                  className="field"
                  type="url"
                  {...register("sourceUrl")}
                />
                {errors.sourceUrl ? (
                  <p className="field-error">{errors.sourceUrl.message}</p>
                ) : null}
              </label>
              <label>
                <span className="field-label">Source title</span>
                <input className="field" {...register("sourceTitle")} />
                {errors.sourceTitle ? (
                  <p className="field-error">{errors.sourceTitle.message}</p>
                ) : null}
              </label>
              <label>
                <span className="field-label">Publication date</span>
                <input
                  className="field"
                  type="date"
                  max={new Date().toISOString().slice(0, 10)}
                  {...register("publicationDate")}
                />
                {errors.publicationDate ? (
                  <p className="field-error">
                    {errors.publicationDate.message}
                  </p>
                ) : null}
              </label>
              <label className="sm:col-span-2">
                <span className="field-label">Source type</span>
                <select className="field" {...register("sourceType")}>
                  {selectedThread?.acceptedSourceTypes.map((type) => (
                    <option value={type} key={type}>
                      {SOURCE_TYPE_LABELS[type]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>
        ) : null}
        {stage === 2 ? (
          <section>
            <h2 className="font-serif text-3xl">Write the finding</h2>
            <div className="mt-6 space-y-5">
              <label>
                <span className="field-label">Contributor summary</span>
                <textarea
                  rows={8}
                  className="field resize-y font-serif text-lg leading-7"
                  {...register("contributorSummary")}
                />
                <div className="mt-1 flex justify-between font-mono text-[10px] text-muted-carbon">
                  <span>
                    {selectedThread
                      ? `${selectedThread.minimumSummaryLength}–${selectedThread.maximumSummaryLength} required`
                      : "Bounded by thread"}
                  </span>
                  <span>{values.contributorSummary.length}</span>
                </div>
                {errors.contributorSummary ? (
                  <p className="field-error">
                    {errors.contributorSummary.message}
                  </p>
                ) : null}
              </label>
              <fieldset>
                <legend className="field-label">Atomic claims (1–5)</legend>
                <div className="space-y-2">
                  {claims.map((_, index) => (
                    <div className="flex gap-2" key={index}>
                      <input
                        className="field"
                        aria-label={`Claim ${index + 1}`}
                        {...register(`keyClaims.${index}`)}
                      />
                      <button
                        type="button"
                        className="icon-button shrink-0"
                        disabled={claims.length === 1}
                        onClick={() =>
                          setValue(
                            "keyClaims",
                            claims.filter((__, i) => i !== index),
                            { shouldValidate: true },
                          )
                        }
                        aria-label={`Remove claim ${index + 1}`}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                {errors.keyClaims ? (
                  <p className="field-error">{errors.keyClaims.message}</p>
                ) : null}
                <button
                  type="button"
                  className="button-secondary mt-2"
                  disabled={claims.length >= 5}
                  onClick={() => setValue("keyClaims", [...claims, ""])}
                >
                  <Plus className="size-3.5" />
                  Add claim
                </button>
              </fieldset>
              <label>
                <span className="field-label">Why is this new?</span>
                <textarea
                  rows={4}
                  className="field"
                  {...register("whyItIsNew")}
                />
                {errors.whyItIsNew ? (
                  <p className="field-error">{errors.whyItIsNew.message}</p>
                ) : null}
              </label>
            </div>
          </section>
        ) : null}
        {stage === 3 ? (
          <section>
            <h2 className="font-serif text-3xl">Review the research docket</h2>
            <p className="mt-2 text-sm leading-6 text-muted-carbon">
              This is the exact contributor-authored material sent to the
              Intelligent Contract. GenLayer validators will independently fetch
              the evidence and may reject it.
            </p>
            <dl className="mt-6 border-t">
              {[
                ["Thread", selectedThread?.title],
                ["Source", values.sourceTitle],
                ["URL", values.sourceUrl],
                ["Published", values.publicationDate],
                ["Type", SOURCE_TYPE_LABELS[values.sourceType]],
                [
                  "Reward if accepted",
                  selectedThread
                    ? formatCredits(selectedThread.rewardCredits)
                    : "–",
                ],
              ].map(([label, value]) => (
                <div
                  className="grid gap-2 border-b py-3 sm:grid-cols-[10rem_1fr]"
                  key={label}
                >
                  <dt className="meta-label">{label}</dt>
                  <dd className="break-all text-sm">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6">
              <p className="eyebrow">Summary</p>
              <p className="mt-2 font-serif text-xl leading-8">
                {values.contributorSummary}
              </p>
            </div>
            <div className="mt-6">
              <p className="eyebrow">Atomic claims</p>
              <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm">
                {claims.map((claim) => (
                  <li key={claim}>{claim}</li>
                ))}
              </ol>
            </div>
            <div className="mt-6 border-l-2 border-provisional pl-4 text-sm leading-6">
              <strong>Acceptance is not guaranteed.</strong> The contract
              determines rewards from the finalized verdict; the model never
              selects an amount or recipient.
            </div>
          </section>
        ) : null}
        <div className="mt-8 flex justify-between border-t pt-5">
          <button
            type="button"
            className="button-secondary"
            disabled={stage === 0 || isSubmitting}
            onClick={() => setStage((current) => current - 1)}
          >
            <ChevronLeft className="size-3.5" />
            Back
          </button>
          {stage < 3 ? (
            <button
              type="button"
              className="button-primary inline-flex"
              onClick={next}
            >
              Continue <ChevronRight className="size-3.5" />
            </button>
          ) : (
            <button
              className="button-primary inline-flex"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Awaiting wallet" : "Submit to GenLayer"}{" "}
              <ExternalLink className="size-3.5" />
            </button>
          )}
        </div>
      </div>
      <aside className="border-t lg:border-l lg:border-t-0 lg:pl-5">
        <p className="eyebrow py-3">Adjudication lens</p>
        <ol className="space-y-4 border-t py-4 text-sm leading-6 text-muted-carbon">
          <li>
            <strong className="text-carbon">01 / Verifiability</strong>
            <br />
            Can validators access and inspect the evidence?
          </li>
          <li>
            <strong className="text-carbon">02 / Fidelity</strong>
            <br />
            Does the summary match what the source establishes?
          </li>
          <li>
            <strong className="text-carbon">03 / Relevance</strong>
            <br />
            Does it answer the bounded research question?
          </li>
          <li>
            <strong className="text-carbon">04 / Novelty</strong>
            <br />
            Does it materially improve the latest 20 accepted marks?
          </li>
        </ol>
      </aside>
    </form>
  );
}

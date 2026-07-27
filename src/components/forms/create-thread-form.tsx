"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { knowledgeAdapter } from "@/lib/adapters";
import {
  createThreadSchema,
  type CreateThreadFormValues,
} from "@/lib/validation/thread";
import {
  SOURCE_TYPE_LABELS,
  THREAD_CATEGORY_LABELS,
  type SourceType,
} from "@/types/domain";
import { useTrackedTransaction } from "@/components/transaction/transaction-context";

const sourceTypes = Object.keys(SOURCE_TYPE_LABELS) as SourceType[];
type CreateThreadFormInput = z.input<typeof createThreadSchema>;

export function CreateThreadForm() {
  const { track } = useTrackedTransaction();
  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateThreadFormInput, unknown, CreateThreadFormValues>({
    resolver: zodResolver(createThreadSchema),
    defaultValues: {
      title: "",
      description: "",
      researchQuestion: "",
      category: "PROTOCOL_ECOSYSTEM",
      acceptedSourceTypes: [
        "OFFICIAL_ANNOUNCEMENT",
        "RESEARCH_PAPER",
        "REPOSITORY",
      ],
      freshnessCutoff: "",
      minimumSummaryLength: 140,
      maximumSummaryLength: 1200,
      rewardCredits: 100,
    },
  });
  const accepted = watch("acceptedSourceTypes");
  const submit = handleSubmit(async (values) =>
    track(await knowledgeAdapter.createThread(values)),
  );
  return (
    <form
      onSubmit={submit}
      className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]"
    >
      <div className="space-y-8">
        <fieldset className="grid gap-5 sm:grid-cols-2">
          <legend className="mb-5 font-serif text-3xl">
            Identity and question
          </legend>
          <label className="sm:col-span-2">
            <span className="field-label">Thread title</span>
            <input className="field" {...register("title")} />
            {errors.title ? (
              <p className="field-error">{errors.title.message}</p>
            ) : null}
          </label>
          <label className="sm:col-span-2">
            <span className="field-label">Research question</span>
            <textarea
              rows={3}
              className="field font-serif text-lg"
              {...register("researchQuestion")}
            />
            {errors.researchQuestion ? (
              <p className="field-error">{errors.researchQuestion.message}</p>
            ) : null}
          </label>
          <label className="sm:col-span-2">
            <span className="field-label">Brief description</span>
            <textarea rows={5} className="field" {...register("description")} />
            {errors.description ? (
              <p className="field-error">{errors.description.message}</p>
            ) : null}
          </label>
          <label>
            <span className="field-label">Category</span>
            <select className="field" {...register("category")}>
              {Object.entries(THREAD_CATEGORY_LABELS).map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="field-label">Freshness cutoff (optional)</span>
            <input
              className="field"
              type="date"
              {...register("freshnessCutoff")}
            />
            <p className="mt-1 font-mono text-[10px] text-muted-carbon">
              Submissions with an earlier publication date are rejected. Leave
              blank for no cutoff.
            </p>
          </label>
        </fieldset>
        <fieldset>
          <legend className="font-serif text-3xl">Evidence boundaries</legend>
          <p className="mt-2 text-sm text-muted-carbon">
            Accepted source types become validator context. Curators cannot
            later use them to manually override a verdict.
          </p>
          <div className="mt-6">
            <p className="field-label">Accepted source types</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {sourceTypes.map((type) => (
                <label
                  className="flex items-center gap-2 border p-3 text-xs"
                  key={type}
                >
                  <input
                    type="checkbox"
                    value={type}
                    checked={accepted.includes(type)}
                    onChange={(event) =>
                      setValue(
                        "acceptedSourceTypes",
                        event.target.checked
                          ? [...accepted, type]
                          : accepted.filter((item) => item !== type),
                        { shouldValidate: true },
                      )
                    }
                  />
                  {SOURCE_TYPE_LABELS[type]}
                </label>
              ))}
            </div>
            {errors.acceptedSourceTypes ? (
              <p className="field-error">
                {errors.acceptedSourceTypes.message}
              </p>
            ) : null}
          </div>
        </fieldset>
        <fieldset>
          <legend className="font-serif text-3xl">
            Summary bounds and deterministic reward
          </legend>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <label>
              <span className="field-label">Min summary</span>
              <input
                className="field"
                type="number"
                {...register("minimumSummaryLength")}
              />
              {errors.minimumSummaryLength ? (
                <p className="field-error">
                  {errors.minimumSummaryLength.message}
                </p>
              ) : null}
            </label>
            <label>
              <span className="field-label">Max summary</span>
              <input
                className="field"
                type="number"
                {...register("maximumSummaryLength")}
              />
              {errors.maximumSummaryLength ? (
                <p className="field-error">
                  {errors.maximumSummaryLength.message}
                </p>
              ) : null}
            </label>
            <label>
              <span className="field-label">Knowledge credits</span>
              <input
                className="field"
                type="number"
                {...register("rewardCredits")}
              />
              {errors.rewardCredits ? (
                <p className="field-error">{errors.rewardCredits.message}</p>
              ) : null}
            </label>
          </div>
        </fieldset>
        <div className="border-t pt-6">
          <button
            className="button-primary inline-flex"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? "Awaiting wallet confirmation"
              : "Create thread on StudioNet"}
          </button>
        </div>
      </div>
      <aside className="border-t lg:border-l lg:border-t-0 lg:pl-5">
        <p className="eyebrow py-3">Curator authority</p>
        <ul className="space-y-4 border-t py-4 text-sm leading-6 text-muted-carbon">
          <li>May define and close a research brief.</li>
          <li>May specify accepted source types and a freshness cutoff.</li>
          <li>
            Cannot manually approve, reject, edit or delete a finalized finding.
          </li>
          <li>Cannot earn credits by submitting to their own thread.</li>
          <li>Reward credits are deterministic and non-monetary.</li>
        </ul>
      </aside>
    </form>
  );
}

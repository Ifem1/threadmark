import { z } from "zod";

export const createThreadSchema = z.object({
  title: z.string().min(6, "Title must be at least 6 characters").max(180, "Keep the title under 180 characters"),
  description: z.string().min(30, "Description must be at least 30 characters").max(2400, "Keep the description under 2400 characters"),
  researchQuestion: z.string().min(20, "Research question must be at least 20 characters").max(1200, "Keep the research question under 1200 characters"),
  category: z.enum([
    "PROTOCOL_ECOSYSTEM",
    "AUTONOMOUS_AGENTS",
    "OPEN_SOURCE_MODELS",
    "AI_GOVERNANCE",
    "ENERGY_STORAGE",
    "CYBERSECURITY",
    "CLIMATE_ADAPTATION",
    "AFRICAN_TECH_INFRASTRUCTURE",
  ]),
  acceptedSourceTypes: z
    .array(
      z.enum([
        "NEWS",
        "RESEARCH_PAPER",
        "OFFICIAL_ANNOUNCEMENT",
        "REPOSITORY",
        "REGULATORY_FILING",
        "BLOG_POST",
        "DATASET",
        "SOCIAL_POST",
      ])
    )
    .min(1, "Choose at least one accepted source type"),
  freshnessCutoff: z.string().optional().default(""),
  minimumSummaryLength: z.coerce.number().int().min(80, "Minimum summary length must be at least 80").max(1000),
  maximumSummaryLength: z.coerce.number().int().min(80).max(4000, "Keep the maximum summary length under 4000"),
  rewardCredits: z.coerce.number().int().min(1, "Reward credits must be positive").max(10000, "Keep reward credits under 10,000"),
}).refine((value) => value.maximumSummaryLength >= value.minimumSummaryLength, {
  message: "Maximum summary length must be at least the minimum",
  path: ["maximumSummaryLength"],
});

export type CreateThreadFormValues = z.infer<typeof createThreadSchema>;

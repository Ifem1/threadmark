import { z } from "zod";

const BLOCKED_HOSTS = ["localhost", "127.0.0.1", "0.0.0.0", "::1"];

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (BLOCKED_HOSTS.includes(lower)) return true;
  if (lower.endsWith(".local")) return true;
  const ipMatch = lower.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipMatch) {
    const [a, b] = ipMatch.slice(1).map(Number);
    if (a === 10) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 127) return true;
  }
  return false;
}

export const sourceUrlSchema = z
  .string()
  .min(1, "Source URL is required")
  .refine((val) => {
    try {
      const u = new URL(val);
      return u.protocol === "http:" || u.protocol === "https:";
    } catch {
      return false;
    }
  }, "Must be a valid http or https URL")
  .refine((val) => {
    try {
      const u = new URL(val);
      return !isPrivateOrLoopbackHost(u.hostname);
    } catch {
      return false;
    }
  }, "Localhost and private-network URLs are not allowed");

export const MIN_SUMMARY_LENGTH = 40;
export const MAX_SUMMARY_LENGTH = 2000;
export const MAX_CLAIM_LENGTH = 240;
export const MIN_CLAIMS = 1;
export const MAX_CLAIMS = 5;

export const evidenceStageSchema = z.object({
  sourceUrl: sourceUrlSchema,
  sourceTitle: z.string().min(3, "Source title is required").max(200, "Keep the title under 200 characters"),
  publicationDate: z.string().min(1, "Publication date is required"),
  sourceType: z.enum([
    "NEWS",
    "RESEARCH_PAPER",
    "OFFICIAL_ANNOUNCEMENT",
    "REPOSITORY",
    "REGULATORY_FILING",
    "BLOG_POST",
    "DATASET",
    "SOCIAL_POST",
  ]),
});

export const findingStageSchema = z.object({
  contributorSummary: z
    .string()
    .min(MIN_SUMMARY_LENGTH, `Summary must be at least ${MIN_SUMMARY_LENGTH} characters`)
    .max(MAX_SUMMARY_LENGTH, `Summary must be under ${MAX_SUMMARY_LENGTH} characters`),
  keyClaims: z
    .array(z.string().min(1, "Claim cannot be empty").max(MAX_CLAIM_LENGTH, `Claims must be under ${MAX_CLAIM_LENGTH} characters`))
    .min(MIN_CLAIMS, "At least one key claim is required")
    .max(MAX_CLAIMS, "No more than five key claims"),
  whyItIsNew: z.string().min(20, "Explain why this is new (at least 20 characters)").max(1600, "Keep this under 1600 characters"),
});

export const submitFindingSchema = z.object({
  threadId: z.string().min(1, "Choose a thread"),
}).merge(evidenceStageSchema).merge(findingStageSchema);

export type SubmitFindingFormValues = z.infer<typeof submitFindingSchema>;

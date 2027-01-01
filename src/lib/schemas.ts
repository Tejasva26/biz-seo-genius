// Server function input schemas, built on the shared limits in validation.ts.
import { z } from "zod";
import { MAX_WORDS, MIN_WORDS } from "./word-count";
import { PublicError } from "./errors";
import { LIMITS } from "./validation";

const optional = (max: number) => z.string().trim().max(max);
const required = (max: number) => optional(max).min(1);

export const briefSchema = z
  .object({
    businessName: required(LIMITS.short),
    industry: required(LIMITS.short),
    product: required(LIMITS.medium),
    audience: required(LIMITS.medium),
    location: required(LIMITS.short),
    topic: required(LIMITS.medium),
  })
  .strict();

export const blogSchema = briefSchema.extend({
  wordCount: z.number().int().min(MIN_WORDS).max(MAX_WORDS).optional(),
});

export const localSchema = z
  .object({
    city: required(LIMITS.short),
    state: optional(LIMITS.short),
    country: optional(LIMITS.short),
    service: required(LIMITS.medium),
    businessName: required(LIMITS.short),
  })
  .strict();

const article = {
  title: required(300),
  keyword: required(200),
};

export const clusterRequestSchema = z
  .object({
    cluster: z
      .object({
        pillar: z.object({ ...article, description: required(2000) }).strict(),
        supporting: z
          .array(
            z
              .object({
                ...article,
                intent: z.enum(["Informational", "Commercial", "Transactional", "Navigational"]),
              })
              .strict(),
          )
          .length(10),
      })
      .strict(),
  })
  .strict();

const labels: Record<string, string> = {
  businessName: "Business Name",
  industry: "Industry",
  product: "Product / Service",
  audience: "Target Audience",
  location: "Target Location",
  topic: "Blog Topic",
  city: "City",
  state: "State",
  country: "Country",
  service: "Service",
};

// Turns a schema failure into a short, readable message.
export function parseInput<T>(schema: z.ZodType<T, z.ZodTypeDef, unknown>, data: unknown): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;

  const issue = result.error.issues[0];
  const label = labels[String(issue?.path[0])];
  if (issue?.path[0] === "wordCount") {
    throw new PublicError(`Word count must be between ${MIN_WORDS} and ${MAX_WORDS}.`);
  }
  if (!label) throw new PublicError("The request was not valid. Please refresh and try again.");
  if (issue.code === "too_big") throw new PublicError(`${label} is too long.`);
  throw new PublicError(`${label} is required.`);
}

// Draft -> fact review -> length correction. The model call is passed in, so
// the whole flow can be tested without Gemini.
import { z } from "zod";
import type { BlogArticle, BlogInput } from "../mock-seo";
import { PublicError } from "../errors";
import { fitToWordCount } from "../fit-words";
import { parseDraft, toArticle, type Draft } from "./article";
import { buildAuditPrompt, buildBlogPrompt, buildRepairPrompt } from "./prompt";
import { filterAuditNames, type GuardContext } from "./guard";
import { draftViolations, enforce, PROBLEMS, replacePassages } from "./review";
import { containsPhrase } from "./text";

export type Generate = (prompt: string) => Promise<string>;

// Optional passes are skipped after this, to stay within hosting time limits.
const TIME_BUDGET_MS = 90_000;

const auditSchema = z.object({
  names: z.array(z.string()).default([]),
  problems: z.array(z.object({ quote: z.string(), reason: z.string() })).default([]),
});
const fixSchema = z.object({
  fixes: z.array(z.object({ id: z.number(), text: z.string() })),
});

// An optional model call: any failure returns null and the guard still applies.
async function ask<S extends z.ZodTypeAny>(
  generate: Generate,
  prompt: string,
  schema: S,
): Promise<z.output<S> | null> {
  try {
    return schema.parse(JSON.parse(await generate(prompt)));
  } catch (error) {
    console.warn("Blog review pass skipped:", error instanceof Error ? error.name : "unknown");
    return null;
  }
}

async function review(
  draft: Draft,
  input: BlogInput,
  generate: Generate,
  hasTime: () => boolean,
): Promise<Draft | null> {
  const audit = hasTime()
    ? await ask(generate, buildAuditPrompt(draft, input), auditSchema)
    : null;
  const whole = JSON.stringify(draft);
  const context: GuardContext = {
    input,
    bannedNames: filterAuditNames(audit?.names ?? [], input).filter((n) => containsPhrase(whole, n)),
  };

  const passages = new Map<string, string>();
  for (const v of draftViolations(draft, context)) passages.set(v.text, PROBLEMS[v.rule]);
  for (const p of audit?.problems.slice(0, 6) ?? []) {
    // Only exact quotes can be replaced safely.
    if (p.quote.length > 25 && whole.includes(JSON.stringify(p.quote).slice(1, -1))) {
      passages.set(p.quote, p.reason);
    }
  }

  let result = draft;
  if (passages.size && hasTime()) {
    const items = [...passages].map(([text, problem], id) => ({ id, text, problem }));
    const reply = await ask(generate, buildRepairPrompt(items), fixSchema);
    const fixes = new Map<string, string>();
    for (const fix of reply?.fixes ?? []) {
      const original = items[fix.id];
      if (original) fixes.set(original.text, fix.text.trim());
    }
    result = replacePassages(result, fixes);
  }

  return enforce(result, context);
}

export async function createBlogArticle(
  input: BlogInput,
  generate: Generate,
): Promise<BlogArticle> {
  const startedAt = Date.now();
  const hasTime = () => Date.now() - startedAt < TIME_BUDGET_MS;

  // Without a requested length (SEO Blog Pack) the article aims for about 1000.
  const target = input.wordCount ?? 1000;
  // For a requested length, draft about 15% long so it can be trimmed exactly.
  const aim = input.wordCount ? Math.round(target * 1.15) : target;
  const prompt = buildBlogPrompt(input, aim, Boolean(input.wordCount));

  const attempt = async (request: string) => {
    const draft = parseDraft(await generate(request));
    const clean = draft && (await review(draft, input, generate, hasTime));
    return clean ? { draft: clean, article: toArticle(clean, input) } : null;
  };

  // One retry for unreadable JSON or a draft that failed review entirely.
  let current = (await attempt(prompt)) ?? (await attempt(prompt));
  if (!current) {
    throw new PublicError("The AI could not produce a reliable article. Please try again.");
  }
  if (!input.wordCount) return current.article;

  let best = current.article;

  // Up to two corrections if the draft cannot be trimmed to size.
  for (let round = 0; ; round++) {
    const exact = fitToWordCount(current.article, target);
    if (exact) return exact;

    const words = current.article.wordCount;
    if (Math.abs(words - target) < Math.abs(best.wordCount - target)) best = current.article;
    if (round === 2 || !hasTime()) break;

    try {
      const next = await attempt(`${prompt}

Your previous draft below has ${words} words, but it must have about ${aim}. ${
        words < aim
          ? "Expand it with further steps, examples and checks in the thinnest sections. Do not pad or repeat."
          : "Tighten it."
      } All rules above still apply.

${JSON.stringify(current.draft)}`);
      if (!next) break;
      current = next;
    } catch (error) {
      console.warn("Length correction failed:", error instanceof Error ? error.message : "unknown");
      break;
    }
  }

  // Could not reach the exact figure: say so on screen instead of hiding it.
  return { ...best, requestedWords: target };
}

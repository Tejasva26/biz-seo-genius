// The model's reply: its schema, parsing, and everything the code (not the
// model) decides, such as the CTA, outline, slug and metadata limits.
import { z } from "zod";
import type { BlogArticle, BlogInput } from "../mock-seo";
import { countWords } from "../fit-words";
import { isSubheading, slugify, SUBHEADING, truncateWords } from "./text";

const text = z.string().trim().min(1);

const draftSchema = z.object({
  seoTitle: text,
  metaDescription: text,
  slug: z.string().default(""),
  h1: text,
  intro: text,
  body: z
    .array(z.object({ heading: text, paragraphs: z.array(z.string().trim()).min(1) }))
    .min(1),
  faqAnswers: z.array(z.object({ q: text, a: text })).min(1),
  conclusion: text,
});

export type Draft = z.infer<typeof draftSchema>;

// Returns null for anything unusable, so the caller can ask again.
export function parseDraft(reply: string): Draft | null {
  const json = reply.slice(reply.indexOf("{"), reply.lastIndexOf("}") + 1);
  try {
    const result = draftSchema.safeParse(JSON.parse(json));
    if (!result.success) {
      console.error(
        "Invalid blog structure:",
        result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
      );
      return null;
    }
    return normalise(result.data);
  } catch {
    console.error("Gemini returned invalid blog JSON.");
    return null;
  }
}

// Removes Markdown the page cannot show and repeated sentences-as-paragraphs.
function normalise(draft: Draft): Draft {
  const plain = (value: string) => value.replace(/\*\*|__|`/g, "").trim();
  const seen = new Set<string>();
  return {
    ...draft,
    intro: plain(draft.intro),
    conclusion: plain(draft.conclusion),
    body: draft.body.map((section) => ({
      heading: plain(section.heading).replace(/^#+\s*/, ""),
      paragraphs: section.paragraphs.flatMap((paragraph) => {
        const value = plain(paragraph)
          .replace(/^#{1,6}\s*/, SUBHEADING)
          .replace(/^(\d+)[.)]\s+/, "Step $1: ")
          .replace(/^[-*•]\s+/, "");
        const key = value.toLowerCase();
        if (!value || (!isSubheading(value) && seen.has(key))) return [];
        seen.add(key);
        return [value];
      }),
    })),
    faqAnswers: draft.faqAnswers.map((faq) => ({ q: plain(faq.q), a: plain(faq.a) })),
  };
}

// Built only from Business Profile values, so it cannot invent an offer,
// price or contact method.
export function buildCta(input: BlogInput): string {
  const name = input.businessName.trim();
  const product = input.product.trim();
  const topic = input.topic.trim();
  const action = "Pick one step from this guide, put it into practice, and note what changes before moving to the next.";
  if (!name || !product) return action;
  return `${action} If you would like help with “${topic}”, ask ${name} about ${product}.`;
}

export function toArticle(draft: Draft, input: BlogInput): BlogArticle {
  const article: BlogArticle = {
    seoTitle: truncateWords(draft.seoTitle, 60),
    metaDescription: truncateWords(draft.metaDescription, 160),
    slug: slugify(draft.slug) || slugify(draft.h1) || "blog",
    h1: draft.h1,
    wordCount: 0,
    // Derived from the body, so the outline always matches the article.
    sections: draft.body.map((section) => ({
      h2: section.heading,
      h3: section.paragraphs.filter(isSubheading).map((p) => p.slice(SUBHEADING.length)),
    })),
    faqs: draft.faqAnswers.map((faq) => faq.q),
    cta: buildCta(input),
    intro: draft.intro,
    body: draft.body,
    faqAnswers: draft.faqAnswers,
    conclusion: draft.conclusion,
  };
  article.wordCount = countWords(article);
  return article;
}

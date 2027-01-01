// Applies the guard to a whole draft: repair once, then remove what remains.
import type { BlogInput } from "../mock-seo";
import { findViolations, type GuardContext, type Kind, type Rule } from "./guard";
import type { Draft } from "./article";
import { escapeRegExp, isSubheading, truncateWords } from "./text";

export const PROBLEMS: Record<Rule, string> = {
  "invented-name": "names a company or person that was never supplied",
  "business-claim": "makes a statement about the business",
  "first-person": "speaks as the business",
  "contact-detail": "contains a contact detail or web address",
  "price-or-offer": "states a price or offer",
  statistic: "states an unsupported statistic",
  guarantee: "promises an outcome",
};

// Every reader-visible string in a draft, with the way it should be checked.
export function draftTexts(draft: Draft): { text: string; kind: Kind }[] {
  return [
    { text: draft.seoTitle, kind: "meta" },
    { text: draft.metaDescription, kind: "meta" },
    { text: draft.slug.replace(/-/g, " "), kind: "meta" },
    { text: draft.h1, kind: "heading" },
    { text: draft.intro, kind: "prose" },
    ...draft.body.flatMap((section) => [
      { text: section.heading, kind: "heading" as const },
      ...section.paragraphs.map((text) => ({ text, kind: "prose" as const })),
    ]),
    ...draft.faqAnswers.flatMap((faq) => [
      { text: faq.q, kind: "question" as const },
      { text: faq.a, kind: "prose" as const },
    ]),
    { text: draft.conclusion, kind: "prose" },
  ];
}

export const draftViolations = (draft: Draft, context: GuardContext) =>
  draftTexts(draft).flatMap(({ text, kind }) => findViolations(text, kind, context));

// Replaces exact passages anywhere in the draft.
export function replacePassages(draft: Draft, fixes: Map<string, string>): Draft {
  const apply = (value: string) => {
    let result = value;
    for (const [from, to] of fixes) {
      result = result.replace(new RegExp(escapeRegExp(from), "g"), () => to);
    }
    return result.replace(/\s{2,}/g, " ").trim();
  };
  return {
    seoTitle: apply(draft.seoTitle),
    metaDescription: apply(draft.metaDescription),
    slug: draft.slug,
    h1: apply(draft.h1),
    intro: apply(draft.intro),
    body: draft.body.map((s) => ({
      heading: apply(s.heading),
      paragraphs: s.paragraphs.map(apply).filter(Boolean),
    })),
    faqAnswers: draft.faqAnswers.map((f) => ({ q: apply(f.q), a: apply(f.a) })),
    conclusion: apply(draft.conclusion),
  };
}

// Last line of defence: no violating text survives. Returns null if so much
// was removed that there is no article left.
export function enforce(draft: Draft, context: GuardContext): Draft | null {
  // An empty string (a repair that gave up) is as unusable as a violation.
  const bad = (text: string, kind: Kind) => !text || findViolations(text, kind, context).length > 0;
  const prose = (text: string) => {
    let result = text;
    for (const { text: sentence } of findViolations(text, "prose", context)) {
      result = result.replace(sentence, "");
    }
    return result.replace(/\s{2,}/g, " ").trim();
  };
  const topic = context.input.topic.trim();
  const safeTopic = bad(topic, "meta") ? "A practical guide" : topic;

  const h1 = bad(draft.h1, "heading") ? safeTopic : draft.h1;
  const intro = prose(draft.intro);
  const conclusion = prose(draft.conclusion);
  const body = draft.body
    .map((section, index) => ({
      heading: bad(section.heading, "heading") ? `Key step ${index + 1}` : section.heading,
      paragraphs: section.paragraphs.map(prose).filter(Boolean),
    }))
    .filter((section) => section.paragraphs.some((p) => !isSubheading(p)));
  const faqAnswers = draft.faqAnswers
    .filter((faq) => !bad(faq.q, "question"))
    .map((faq) => ({ q: faq.q, a: prose(faq.a) }))
    .filter((faq) => faq.a);

  if (!intro || !conclusion || !body.length) return null;

  return {
    seoTitle: bad(draft.seoTitle, "meta") ? truncateWords(safeTopic, 60) : draft.seoTitle,
    metaDescription: bad(draft.metaDescription, "meta")
      ? truncateWords(`A practical guide to ${safeTopic}.`, 160)
      : draft.metaDescription,
    slug: bad(draft.slug.replace(/-/g, " "), "meta") ? "" : draft.slug,
    h1,
    intro,
    body,
    faqAnswers,
    conclusion,
  };
}

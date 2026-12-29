import type { BlogInput } from "@/lib/mock-seo";

export const input: BlogInput = {
  businessName: "Rank Sathi",
  industry: "Digital Marketing",
  product: "SEO Services",
  audience: "Small business owners",
  location: "Delhi",
  topic: "Local SEO for Small Businesses in Delhi",
};

// Lengths vary, as real prose does, so exact trimming is possible.
const sentence = (n: number) =>
  `Item ${n} explains how a shop owner can check one profile detail and correct it today${" before closing".repeat(n % 3)}${n % 2 ? " again" : ""}.`;
export const paragraph = (start: number, count = 4) =>
  Array.from({ length: count }, (_, i) => sentence(start + i)).join(" ");

export const draft = (sections = 4, perSection = 3) => ({
  seoTitle: "Local SEO for Small Businesses in Delhi",
  metaDescription: "A practical local SEO plan for Delhi shop owners, with steps and checks.",
  slug: "local-seo-small-businesses-delhi",
  h1: "How Delhi Small Businesses Can Improve Local Search Visibility",
  intro: "Start by verifying your Google Business Profile. Then make every detail match.",
  body: Array.from({ length: sections }, (_, s) => ({
    heading: `Practical area ${s + 1}`,
    paragraphs: [
      "### What to check",
      ...Array.from({ length: perSection }, (_, p) => paragraph(s * 100 + p * 10)),
    ],
  })),
  faqAnswers: [
    { q: "Do I need a website first?", a: "No. You can start with a profile. Add a website later." },
    { q: "How often should I update it?", a: "Check it monthly. Update hours before holidays." },
  ],
  conclusion: "This week, verify the profile and correct your opening hours.",
});

// A stand-in for Gemini: answers each kind of request in turn.
export function fakeModel(options: {
  drafts: unknown[];
  audit?: unknown;
  fixes?: unknown;
}) {
  const prompts: string[] = [];
  let next = 0;
  const generate = async (prompt: string) => {
    prompts.push(prompt);
    if (prompt.startsWith("You are a sceptical fact-checker")) {
      return JSON.stringify(options.audit ?? { names: [], problems: [] });
    }
    if (prompt.startsWith("Rewrite each passage")) {
      return JSON.stringify(options.fixes ?? { fixes: [] });
    }
    const reply = options.drafts[Math.min(next++, options.drafts.length - 1)];
    return typeof reply === "string" ? reply : JSON.stringify(reply);
  };
  return { generate, prompts };
}

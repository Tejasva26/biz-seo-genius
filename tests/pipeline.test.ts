import { describe, expect, it, vi } from "vitest";
import { createBlogArticle } from "@/lib/blog/pipeline";
import { draftViolations } from "@/lib/blog/review";
import { countWords, fitToWordCount } from "@/lib/fit-words";
import { blogSchema, parseInput } from "@/lib/schemas";
import { draft, fakeModel, input } from "./fixtures";

vi.spyOn(console, "warn").mockImplementation(() => {});
vi.spyOn(console, "error").mockImplementation(() => {});

const textOf = (value: unknown) => JSON.stringify(value);

describe("word count", () => {
  it.each([
    [300, 2, 3],
    [1000, 6, 3],
    [2000, 8, 4],
  ])("returns exactly %i article words", async (wordCount, sections, perSection) => {
    const model = fakeModel({ drafts: [draft(sections, perSection)] });
    const article = await createBlogArticle({ ...input, wordCount }, model.generate);
    expect(countWords(article)).toBe(wordCount);
    expect(article.wordCount).toBe(wordCount);
    expect(article.requestedWords).toBeUndefined();
  });

  it("asks for an expansion when the draft is short", async () => {
    const model = fakeModel({ drafts: [draft(2, 1), draft(6, 3)] });
    const article = await createBlogArticle({ ...input, wordCount: 1000 }, model.generate);
    expect(countWords(article)).toBe(1000);
    expect(model.prompts.some((p) => p.includes("Expand it"))).toBe(true);
  });

  it("says so when the length cannot be reached", async () => {
    const model = fakeModel({ drafts: [draft(2, 1)] });
    const article = await createBlogArticle({ ...input, wordCount: 3000 }, model.generate);
    expect(article.requestedWords).toBe(3000);
    expect(article.wordCount).toBe(countWords(article));
  });

  it("never splits a subheading or quoted message, or counts the marker", () => {
    const base = toFit('### Why? How it works\u0000Send this: "Hello there. Visit soon" today. Then wait a day.');
    const fitted = fitToWordCount(base, countWords(base) - 4)!;
    expect(fitted.body[0]!.paragraphs[0]).toBe("### Why? How it works");
    expect(fitted.body[0]!.paragraphs[1]).toContain('"Hello there. Visit soon"');
  });
});

function toFit(joined: string) {
  return {
    seoTitle: "t", metaDescription: "m", slug: "s", h1: "Title", wordCount: 0,
    sections: [], faqs: [], cta: "Go.", intro: "Intro.", conclusion: "End.",
    body: [{ heading: "Head", paragraphs: joined.split("\u0000") }], faqAnswers: [],
  };
}

describe("fact review on the final article", () => {
  const dirty = () => {
    const d = draft(5, 3);
    d.seoTitle = "Local SEO Tips by Acme Digital";
    d.intro += " Acme Digital has helped hundreds of shops.";
    d.body[0]!.heading = "How Brightleaf does it";
    d.body[1]!.paragraphs.push("Around 46% of searches are local. Check your hours weekly.");
    d.body[2]!.paragraphs.push("Ask Priya Verma, who runs Zylo, how she did it.");
    d.faqAnswers.push({ q: "What does Acme Digital charge?", a: "It charges ₹5,000." });
    d.conclusion += " Call us on 98765 43210.";
    return d;
  };

  it("leaves nothing invented, even if repair and audit do nothing useful", async () => {
    const model = fakeModel({ drafts: [dirty()], audit: "not an object" });
    const article = await createBlogArticle({ ...input, wordCount: 800 }, model.generate);
    expect(textOf(article)).not.toMatch(/Acme|46%|₹|98765/);
    expect(textOf(article)).toContain("Check your hours weekly.");
    expect(countWords(article)).toBe(800);
    expect(draftViolations(article, { input })).toEqual([]);
  });

  it("removes names only the audit can recognise", async () => {
    const model = fakeModel({
      drafts: [dirty()],
      audit: { names: ["Zylo", "Brightleaf", "Priya Verma", "Google"], problems: [] },
    });
    const article = await createBlogArticle(input, model.generate);
    expect(textOf(article)).not.toMatch(/Zylo|Brightleaf|Priya/);
    expect(article.intro).toContain("Google Business Profile");
  });

  it("uses a repaired sentence, but rejects a repair that invents again", async () => {
    const d = draft(3, 2);
    d.body[0]!.paragraphs.push("Studies show photos matter a lot.");
    d.body[1]!.paragraphs.push("Around 70% of people call first.");
    const model = fakeModel({
      drafts: [d],
      fixes: {
        fixes: [
          { id: 0, text: "Real photos help customers judge the shop." },
          { id: 1, text: "Acme Digital found most people call first." },
        ],
      },
    });
    const article = await createBlogArticle(input, model.generate);
    expect(textOf(article)).toContain("Real photos help customers judge the shop.");
    expect(textOf(article)).not.toMatch(/Acme|70%|Studies show/);
  });

  it("never leaves a blank heading or title when a repair gives up", async () => {
    const d = draft(3, 2);
    d.h1 = "Local SEO the Acme Digital way";
    d.seoTitle = "Acme Digital SEO guide";
    d.body[0]!.heading = "What Acme Digital advises";
    const fixes = { fixes: [0, 1, 2].map((id) => ({ id, text: "" })) };
    const article = await createBlogArticle(input, fakeModel({ drafts: [d], fixes }).generate);
    expect(article.h1).toBe(input.topic);
    expect(article.seoTitle).not.toBe("");
    expect(article.body[0]!.heading).toBe("Key step 1");
  });

  it("builds the outline, FAQs list and metadata from the article", async () => {
    const d = { ...draft(), seoTitle: "A very long title ".repeat(8), slug: "My Slug!! Delhi" };
    const article = await createBlogArticle(input, fakeModel({ drafts: [d] }).generate);
    expect(article.sections.map((s) => s.h2)).toEqual(article.body.map((s) => s.heading));
    expect(article.sections[0]!.h3).toEqual(["What to check"]);
    expect(article.faqs).toEqual(article.faqAnswers.map((f) => f.q));
    expect(article.seoTitle.length).toBeLessThanOrEqual(60);
    expect(article.slug).toBe("my-slug-delhi");
  });
});

describe("invalid Gemini JSON", () => {
  it("retries once", async () => {
    const model = fakeModel({ drafts: ["Sorry, here is your blog:", draft()] });
    await expect(createBlogArticle(input, model.generate)).resolves.toHaveProperty("h1");
  });

  it("accepts JSON wrapped in a code fence", async () => {
    const model = fakeModel({ drafts: ["```json\n" + JSON.stringify(draft()) + "\n```"] });
    await expect(createBlogArticle(input, model.generate)).resolves.toHaveProperty("h1");
  });

  it.each(["not json", '{"h1":"only"}'])("shows a readable error for %s", async (bad) => {
    const model = fakeModel({ drafts: [bad] });
    await expect(createBlogArticle(input, model.generate)).rejects.toThrow(
      "could not produce a reliable article",
    );
  });
});

describe("Business Profile fields", () => {
  it("accepts a complete profile", () => {
    expect(parseInput(blogSchema, { ...input, wordCount: 1000 })).toMatchObject(input);
  });

  it.each(["businessName", "industry", "product", "audience", "location", "topic"])(
    "rejects a blank %s at the server",
    (field) => {
      expect(() => parseInput(blogSchema, { ...input, [field]: " " })).toThrow("is required");
    },
  );

  it("still produces a neutral article if fields are empty inside the pipeline", async () => {
    const empty = { ...input, businessName: "", product: "" };
    const model = fakeModel({ drafts: [draft()] });
    const article = await createBlogArticle(empty, model.generate);
    expect(article.cta).not.toMatch(/Rank Sathi|SEO Services/);
    expect(model.prompts[0]).toContain('"businessName": ""');
  });
});

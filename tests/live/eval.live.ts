// Generates real articles with your Gemini key and saves them for review.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { generateBlogWithGemini } from "@/lib/gemini.server";
import { draftViolations } from "@/lib/blog/review";
import { countWords } from "@/lib/fit-words";

const input = {
  businessName: process.env["EVAL_BUSINESS_NAME"] ?? "Test Business",
  industry: "Digital Marketing",
  product: "SEO Services",
  audience: "Small business owners",
  location: "Delhi",
  topic: "Local SEO for Small Businesses in Delhi",
  wordCount: 1000,
};

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

it("writes two articles to eval-output/", async () => {
  expect(process.env["GEMINI_API_KEY"], "Set GEMINI_API_KEY in .env.local").toBeTruthy();
  mkdirSync("eval-output", { recursive: true });

  for (const n of [1, 2]) {
    const started = Date.now();
    const a = await generateBlogWithGemini(input);
    const report = [
      `Words: ${countWords(a)} (asked ${input.wordCount}) | Seconds: ${Math.round((Date.now() - started) / 1000)}`,
      `Model: ${process.env["GEMINI_BLOG_MODEL"] || "gemini-3.5-flash-lite"}`,
      `Guard findings: ${draftViolations(a, { input }).length}`,
      `SEO title (${a.seoTitle.length}): ${a.seoTitle}`,
      `Meta (${a.metaDescription.length}): ${a.metaDescription}`,
      `Slug: ${a.slug}`,
      "",
      `# ${a.h1}`,
      a.intro,
      ...a.body.flatMap((s) => [`## ${s.heading}`, ...s.paragraphs]),
      "## FAQs",
      ...a.faqAnswers.map((f) => `**${f.q}**\n${f.a}`),
      "## Conclusion",
      a.conclusion,
      a.cta,
    ].join("\n\n");
    writeFileSync(`eval-output/article-${n}.md`, report);
    console.log(`Saved eval-output/article-${n}.md (${countWords(a)} words)`);
  }
});

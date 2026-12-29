// Brings a blog to an exact word count by removing whole sentences.
// AI models cannot count words reliably, so the code does the final sizing.
import type { BlogArticle } from "./mock-seo";
import { isSubheading, splitSentences } from "./blog/text";

// A subheading marker is formatting, not a word.
const words = (text: string) => text.split(/\s+/).filter((w) => w && w !== "###").length;

// Everything the reader sees in the article, excluding SEO metadata and outline.
export function countWords(blog: BlogArticle): number {
  return words(
    [
      blog.h1,
      blog.intro,
      ...blog.body.flatMap((section) => [section.heading, ...section.paragraphs]),
      ...blog.faqAnswers.flatMap((faq) => [faq.q, faq.a]),
      blog.conclusion,
      blog.cta,
    ].join(" "),
  );
}

// Returns a copy with exactly `target` words, or null if that cannot be done
// (the draft is too short, or no set of sentences adds up to the difference).
export function fitToWordCount(draft: BlogArticle, target: number): BlogArticle | null {
  const excess = countWords(draft) - target;
  if (excess < 0) return null;

  const blog: BlogArticle = structuredClone(draft);
  if (excess === 0) return { ...blog, wordCount: target };

  // Every paragraph-like piece of text, with a way to write it back.
  const blocks = [
    { text: blog.intro, set: (t: string) => (blog.intro = t) },
    ...blog.body.flatMap((section) =>
      section.paragraphs.map((text, i) => ({
        text,
        set: (t: string) => (section.paragraphs[i] = t),
      })),
    ),
    ...blog.faqAnswers.map((faq) => ({ text: faq.a, set: (t: string) => (faq.a = t) })),
    { text: blog.conclusion, set: (t: string) => (blog.conclusion = t) },
  ].map((block) => ({
    ...block,
    // A subheading is kept or left whole.
    parts: isSubheading(block.text) ? [block.text] : splitSentences(block.text),
  }));

  // The first sentence of each block stays. Later sentences are tried first
  // from the ends of blocks, so cuts are spread across the article.
  const removable = blocks
    .flatMap((block, b) =>
      block.parts.slice(1).map((part, i) => ({
        b,
        s: i + 1,
        size: words(part),
        fromEnd: block.parts.length - 2 - i,
      })),
    )
    .sort((x, y) => x.fromEnd - y.fromEnd);

  // Subset sum: reach[n] is the last sentence used to total n words.
  const reach = new Array<number>(excess + 1).fill(-1);
  reach[0] = removable.length;

  removable.forEach((item, index) => {
    for (let total = excess; total >= item.size; total--) {
      if (reach[total] === -1 && reach[total - item.size] !== -1) reach[total] = index;
    }
  });

  if (reach[excess] === -1) return null;

  const cut = new Set<string>();
  for (let total = excess; total > 0; ) {
    const item = removable[reach[total]!]!;
    cut.add(`${item.b}:${item.s}`);
    total -= item.size;
  }

  blocks.forEach((block, b) => {
    const kept = block.parts.filter((_, s) => !cut.has(`${b}:${s}`));
    if (kept.length < block.parts.length) block.set(kept.join(" "));
  });

  return { ...blog, wordCount: target };
}

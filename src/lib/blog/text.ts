// Small text helpers shared by the blog safeguards and word-count fitting.

// Marker for a subheading stored inside a section's paragraphs. It is valid
// Markdown, so copy and download need no special handling.
export const SUBHEADING = "### ";
export const isSubheading = (text: string) => text.startsWith(SUBHEADING);

// Hides quoted wording (sample messages, review replies) while keeping length.
export const maskQuotes = (text: string) =>
  text.replace(/(["“])([^"“”]*)(["”])/g, (_, open, inner: string, close) =>
    open + "q".repeat(inner.length) + close,
  );

const BOUNDARY =
  /(?<!\b(?:e\.g|i\.e|vs|etc|Mr|Mrs|Ms|Dr|St|No|Rs)\.)(?<!^\d+\.)(?<=[.!?]["”’)]?)\s+(?=["“‘(]?[A-Z0-9₹])/g;

// Splits into sentences without ever cutting inside a quotation.
export function splitSentences(text: string): string[] {
  const source = text.trim();
  const parts: string[] = [];
  let start = 0;
  for (const match of maskQuotes(source).matchAll(BOUNDARY)) {
    parts.push(source.slice(start, match.index));
    start = match.index + match[0].length;
  }
  parts.push(source.slice(start));
  return parts.filter(Boolean);
}

export const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const containsPhrase = (text: string, phrase: string) =>
  new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(phrase)}(?![\\p{L}\\p{N}])`, "iu").test(text);

// Cuts at a word boundary and drops dangling joining words.
export function truncateWords(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return clean
    .slice(0, max + 1)
    .replace(/\s+\S*$/, "")
    .slice(0, max)
    .replace(/(\s+(a|an|and|the|for|in|of|to|with|or|on|your))+$/i, "")
    .replace(/[\s,:;|&–—-]+$/, "");
}

export const slugify = (value: string) =>
  truncateWords(value.toLowerCase().replace(/[^a-z0-9]+/g, " "), 70).replace(/ /g, "-");

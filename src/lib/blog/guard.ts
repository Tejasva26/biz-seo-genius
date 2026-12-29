// Deterministic checks on the finished article. The prompt asks the model not
// to invent facts; this file verifies it, sentence by sentence.
import type { BlogInput } from "../mock-seo";
import { containsPhrase, maskQuotes, splitSentences, isSubheading } from "./text";

export type Rule =
  | "invented-name"
  | "business-claim"
  | "first-person"
  | "contact-detail"
  | "price-or-offer"
  | "statistic"
  | "guarantee";

export interface GuardContext {
  input: BlogInput;
  // Names the editorial audit reported as invented (already filtered).
  bannedNames?: string[];
}

export interface Violation {
  rule: Rule;
  text: string;
}

export type Kind = "prose" | "heading" | "question" | "meta";

const supplied = (input: BlogInput) =>
  [input.businessName, input.industry, input.product, input.audience, input.location, input.topic]
    .join(" | ")
    .toLowerCase();

// Real platforms and institutions an article may legitimately mention.
const KNOWN_NAMES = [
  "google", "google business profile", "google maps", "google search", "google search console",
  "google analytics", "google ads", "google keyword planner", "google trends", "pagespeed insights",
  "lighthouse", "bing", "bing places", "apple", "apple business connect", "facebook", "instagram",
  "whatsapp", "whatsapp business", "youtube", "linkedin", "meta", "justdial", "indiamart",
  "sulekha", "yelp", "wordpress", "shopify", "wix", "schema.org", "semrush", "ahrefs", "moz",
  "whitespark", "brightlocal", "screaming frog", "canva", "excel", "google sheets",
];

// Drops audit results that are real platforms or part of what the user supplied.
export function filterAuditNames(names: string[], input: BlogInput): string[] {
  const allowed = supplied(input);
  return [...new Set(names.map((name) => name.trim()))].filter(
    (name) =>
      name.length > 2 &&
      /^\p{Lu}/u.test(name) &&
      !KNOWN_NAMES.includes(name.toLowerCase()) &&
      !allowed.includes(name.toLowerCase()),
  );
}

const PLACEHOLDER =
  /\bacme\b|\b(?:xyz|abc)\s+(?:company|co\b|agency|digital|solutions|enterprises|corp|ltd|stores?|shop|bakery|services|traders)|\[(?:your|business|company|insert|name|phone|city|brand|client)[^\]]*\]|\bexample\s+(?:company|agency|business name)\b|\blorem ipsum\b/i;

const LEGAL_NAME =
  /\b(?:\p{Lu}[\p{L}&'-]*\s+){1,4}(?:Pvt\.?\s?Ltd\b\.?|Private Limited\b|LLC\b|LLP\b|Inc\b\.?|Ltd\b\.?)/gu;

const NAMED_BUSINESS =
  /\b(?:company|business|agency|brand|shop|store|bakery|salon|clinic|restaurant|cafe|café|firm|startup|boutique|studio|client|customer|owner)\b[^.!?]{0,30}?\b(?:called|named)\s+["“‘]?\p{Lu}/u;

const AGENCY_NAME =
  /\b(?:at|with|by|from|contact|hire|like)\s+((?:\p{Lu}[\p{L}'&-]*\s+){1,3})(?:Digital|Solutions|Agency|Media|Labs|Studio|Consultants|Technologies|Enterprises|Infotech)\b/gu;

const GENERIC_WORDS = new Set(
  ("a an the your our this that local digital paid social online offline print earned owned search " +
    "marketing business google meta content email video technology technical web mobile cloud " +
    "creative creator business ad seo small any every each one new in on for").split(" "),
);

const EMAIL = /[\w.+-]+@[\w-]+\.[a-z]{2,}/i;
const URL_LIKE = /(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:com|in|net|org|co|io|biz|info)\b/gi;
const ALLOWED_DOMAINS = /(?:^|[./])(?:google\.com|schema\.org|bing\.com)\b/i;
const PHONE = /\+?\(?\d[\d\s().-]{8,}\d/g;
const CURRENCY = /(?:₹|\$|£|€)\s?\d|\b(?:Rs\.?|INR|USD)\s?\d|\d[\d,]*\s?(?:rupees|dollars)\b/;
const OFFER =
  /\b(?:claim|get|grab|request|book|schedule)\s+(?:a|an|your)\s+free\s+(?:consultation|strategy (?:call|session)|trial|quote|demo)\b|\b\d+\s?%\s+off\b|\b(?:promo|discount) code\b|\bbook (?:a|your) (?:call|consultation|demo|appointment) (?:with|today)\b/i;
const STATISTIC =
  /\b(?!100\s?%)\d+(?:\.\d+)?\s?(?:%|percent\b|per cent\b)|\b(?:studies|surveys)\s+(?:show|shows|suggest|suggests|indicate|indicates|reveal|reveals|found|prove|proves)\b|(?<!keyword |your )\bresearch\s+(?:shows|suggests|indicates|reveals|proves)\b|\baccording to (?:a |one |recent )*(?:study|survey|research|report)\b|\b\d+\s+(?:out of|in)\s+\d+\s+(?:consumers|customers|people|searches|users|businesses)\b/i;
// A guarantee of a marketing outcome. A product warranty is not one.
const PROMISE =
  /\bguarantee[ds]?\b[^.!?]{0,60}?\b(?:rank\w*|position|traffic|leads?|sales|revenue|results?|top|first page|visibility|growth)\b|\b(?:rank\w*|traffic|leads?|results?)\b[^.!?]{0,30}?\bguaranteed\b|\bwill (?:double|triple) your\b|\bwill (?:rank you|get you to) (?:first|#1|number one)\b/i;
const NEGATION = /\b(?:no|not|never|cannot|can't|nobody|none|without|avoid|beware|wary|sceptical|skeptical|if|claims?|claiming)\b|n['’]t\b/i;
const FIRST_PERSON = /\b(?:[Ww]e|[Ww]e['’](?:re|ve|ll)|[Oo]ur)\b|\b(?:contact|call|email|message|visit) us\b/;

export function checkSentence(sentence: string, kind: Kind, context: GuardContext): Rule | null {
  const { input } = context;
  const allowed = supplied(input);
  const isSupplied = (value: string) => allowed.includes(value.trim().toLowerCase());
  const unquoted = maskQuotes(sentence);

  const placeholder = sentence.match(PLACEHOLDER);
  if (placeholder && !isSupplied(placeholder[0])) return "invented-name";
  if ((context.bannedNames ?? []).some((name) => containsPhrase(sentence, name))) {
    return "invented-name";
  }
  if ([...sentence.matchAll(LEGAL_NAME)].some((m) => !isSupplied(m[0]))) return "invented-name";
  if (NAMED_BUSINESS.test(sentence)) return "invented-name";
  for (const match of sentence.matchAll(AGENCY_NAME)) {
    const words = match[1]!.trim().split(/\s+/);
    if (words.some((w) => !GENERIC_WORDS.has(w.toLowerCase())) && !isSupplied(words.join(" "))) {
      return "invented-name";
    }
  }

  const email = sentence.match(EMAIL);
  if (email && !isSupplied(email[0])) return "contact-detail";
  for (const [url] of sentence.matchAll(URL_LIKE)) {
    if (!ALLOWED_DOMAINS.test(url) && !isSupplied(url)) return "contact-detail";
  }
  for (const [number] of sentence.matchAll(PHONE)) {
    if (number.replace(/\D/g, "").length >= 10 && !isSupplied(number)) return "contact-detail";
  }

  const price = sentence.match(CURRENCY);
  if (price && !isSupplied(price[0])) return "price-or-offer";
  if (OFFER.test(unquoted)) return "price-or-offer";

  const statistic = sentence.match(STATISTIC);
  if (statistic && !isSupplied(statistic[0])) return "statistic";
  if (PROMISE.test(unquoted) && !NEGATION.test(unquoted) && kind !== "question") {
    return "guarantee";
  }

  // The article is educational. Business facts belong only in the built CTA.
  const name = input.businessName.trim();
  const distinctive =
    name &&
    ![input.industry, input.product, input.location, input.topic].some((field) =>
      field.toLowerCase().includes(name.toLowerCase()),
    );
  if (kind === "prose" && distinctive && containsPhrase(sentence, name)) return "business-claim";
  if (kind === "prose" && FIRST_PERSON.test(unquoted)) return "first-person";

  return null;
}

export function findViolations(text: string, kind: Kind, context: GuardContext): Violation[] {
  const units = kind === "prose" && !isSubheading(text) ? splitSentences(text) : [text];
  return units.flatMap((unit) => {
    const rule = checkSentence(unit, isSubheading(unit) ? "heading" : kind, context);
    return rule ? [{ rule, text: unit }] : [];
  });
}

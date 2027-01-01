import { describe, expect, it } from "vitest";
import { checkSentence, filterAuditNames, type Kind, type Rule } from "@/lib/blog/guard";
import { buildCta } from "@/lib/blog/article";
import { input } from "./fixtures";

const check = (text: string, kind: Kind = "prose", extra = {}) =>
  checkSentence(text, kind, { input: { ...input, ...extra } });

describe("business-name protection", () => {
  it.each<[string, Rule]>([
    ["Acme Digital can help you rank locally.", "invented-name"],
    ["Many owners work with Brightleaf Solutions for this.", "invented-name"],
    ["Sharma Traders Pvt. Ltd. updated its listing.", "invented-name"],
    ["Imagine a bakery called Sweet Crumbs in the area.", "invented-name"],
    ["Add [Your Business Name] to the title.", "invented-name"],
    ["Rank Sathi delivers proven results for shops.", "business-claim"],
    ["At our agency, we have helped many owners.", "first-person"],
    ["Email hello@example.org for help.", "contact-detail"],
    ["Call +91 98765 43210 today.", "contact-detail"],
    ["Visit www.ranksathi.in to begin.", "contact-detail"],
    ["Packages start at ₹4,999 per month.", "price-or-offer"],
    ["Claim a free consultation before you start.", "price-or-offer"],
    ["Around 46% of searches have local intent.", "statistic"],
    ["Studies show that photos bring more calls.", "statistic"],
    ["This method guarantees a top ranking.", "guarantee"],
  ])("flags: %s", (text, rule) => expect(check(text)).toBe(rule));

  it.each([
    "Verify your Google Business Profile and check it in Google Maps.",
    "List the shop on Justdial and IndiaMART if your buyers use them.",
    "Use a free tool called Google Search Console to see queries.",
    "Start with Paid Media only after your listing is complete.",
    "Compare Local Digital Marketing options in Delhi.",
    "No one can guarantee a first-place ranking.",
    'Reply with "Thank you for visiting. We hope to see you again."',
    "Shops in Karol Bagh and Lajpat Nagar face different competition.",
    "Answer every review within 2 days, between 10 and 6 if possible.",
    "Check that the details are 100% consistent.",
    "Since 2024, many features have changed.",
    "Official steps are at support.google.com for reference.",
  ])("allows: %s", (text) => expect(check(text)).toBeNull());

  // Ordinary advice from several industries that a blunt filter would delete.
  it.each([
    "If your Performance data shows fewer calls, check your opening hours.",
    "Your keyword research shows which phrases buyers type.",
    "State your repair guarantee clearly on the service page.",
    "Add a free quote button if you estimate jobs before starting them.",
    "A salon can offer a free consultation before a colour treatment.",
    "Schedule posts with Creator Studio or the Instagram app.",
    "Suppose a tailor in west Delhi wants more alteration orders.",
    "A clinic should never promise results to patients.",
    "If your shop does not guarantee same-day delivery, do not claim it.",
    "Open from 9.30 am to 8 pm, Monday to Saturday.",
    "Add your GSTIN and PIN code where the form asks for them.",
  ])("keeps legitimate advice: %s", (text) => expect(check(text)).toBeNull());

  it("allows names, prices and numbers the user actually supplied", () => {
    expect(check("Acme Digital", "heading", { businessName: "Acme Digital" })).toBeNull();
    expect(check("Compare a ₹500 thali with others.", "prose", { topic: "₹500 thali" })).toBeNull();
  });

  it("does not treat real platforms or supplied values as audit findings", () => {
    expect(
      filterAuditNames(["Google", "WhatsApp", "Rank Sathi", "Delhi", "Brightleaf"], input),
    ).toEqual(["Brightleaf"]);
  });
});

describe("call to action", () => {
  it("uses only profile values", () => {
    const cta = buildCta(input);
    expect(cta).toContain("ask Rank Sathi about SEO Services");
    expect(cta).not.toMatch(/call|email|free|₹|www|http/i);
  });

  it.each([{ businessName: "" }, { product: "  " }])("is neutral when %o is missing", (missing) => {
    const cta = buildCta({ ...input, ...missing });
    expect(cta).not.toContain("Rank Sathi");
    expect(cta).not.toContain("SEO Services");
    expect(cta).toMatch(/Pick one step/);
  });
});

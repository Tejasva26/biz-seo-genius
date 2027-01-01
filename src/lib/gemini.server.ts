
import "@tanstack/react-start/server-only";
import { ApiError, GoogleGenAI } from "@google/genai";
import { PublicError } from "./errors";
import { z } from "zod";
import type {
  BlogArticle,
  BlogInput,
  KeywordRow,
  ContentCluster,
  LinkSuggestion,
  ContentCalendarRow,
  LocalSeoInput,
  LocalSeoPack,
} from "./mock-seo";
import { createBlogArticle } from "./blog/pipeline";
// Validate the structure of Gemini's generated keywords.
const keywordSchema = z.array(
  z.object({
    keyword: z.string(),
    type: z.enum(["Primary", "Secondary", "Long-tail"]),
    intent: z.enum([
      "Informational",
      "Commercial",
      "Transactional",
      "Navigational",
    ]),
    reason: z.string(),
    volume: z.number().int().nonnegative(),
    difficulty: z.number().min(0).max(100),
  })
);
// Validate the structure of Gemini's generated content cluster.
const contentClusterSchema = z.object({
  pillar: z.object({
    title: z.string(),
    keyword: z.string(),
    description: z.string(),
  }),
  supporting: z.array(
    z.object({
      title: z.string(),
      keyword: z.string(),
      intent: z.enum([
        "Informational",
        "Commercial",
        "Transactional",
        "Navigational",
      ]),
    })
  ).length(10),
});
const linkSuggestionSchema = z.object({
  source: z.string(),
  target: z.string(),
  anchor: z.string(),
  reason: z.string(),
});

const linkSuggestionsSchema = z.array(linkSuggestionSchema).length(19);
const localSeoSchema = z.object({
  title: z.string().min(1),
  landingCopy: z.string().min(1),
  metaDescription: z.string().min(1).max(160),
  faqs: z
    .array(
      z.object({
        q: z.string().min(1),
        a: z.string().min(1),
      })
    )
    .length(4),
});

// Validate the structure of Gemini's generated content calendar.
const contentCalendarSchema = z.array(
  z.object({
    day: z.number().int().min(1).max(30),
    date: z.string(),
    topic: z.string().min(1),
    keyword: z.string().min(1),
    intent: z.enum([
      "Informational",
      "Commercial",
      "Transactional",
      "Navigational",
    ]),
    priority: z.enum(["High", "Medium", "Low"]),
  })
).length(30);

// Generate content using Google Gemini.

export async function generateWithGemini(
  prompt: string,
  options: { json?: boolean; model?: string | undefined } = {},
) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.error("GEMINI_API_KEY is not set on the server.");
    throw new PublicError("AI generation is not configured on the server.");
  }

  const ai = new GoogleGenAI({ apiKey });
  const startedAt = Date.now();

  try {
    const response = await ai.models.generateContent({
      model: options.model || "gemini-3.5-flash-lite",
      contents: prompt,
      config: {
        ...(options.json && { responseMimeType: "application/json" }),
        httpOptions: {
          timeout: 120_000,
          retryOptions: {
            attempts: 3,
            initialDelay: 1,
            maxDelay: 4,
            expBase: 2,
            jitter: 0.3,
          },
        },
      },
    });

    const text = response.text;

    if (!text?.trim()) {
      console.error("Gemini returned an empty response.");
      throw new PublicError(
        "The AI returned an empty response. Please try again.",
      );
    }

    console.info(
      `Gemini generation completed in ${Date.now() - startedAt}ms.`,
    );

    return text;
  } catch (error) {
    if (error instanceof PublicError) {
      throw error;
    }

    const status = error instanceof ApiError ? error.status : undefined;

    console.error("Gemini request failed.", {
      status: status ?? "network or timeout error",
      durationMs: Date.now() - startedAt,
    });

    if (status === 429) {
      throw new PublicError(
        "The AI service is currently busy. Please try again shortly.",
      );
    }

    if (status === 503 || status === 502 || status === 504) {
      throw new PublicError(
        "The AI service is temporarily unavailable. Please try again shortly.",
      );
    }

    if (status === 401 || status === 403) {
      throw new PublicError(
        "The AI service configuration needs attention. Please contact support.",
      );
    }

    throw new PublicError(
      "AI generation could not be completed. Please try again.",
    );
  }
}


// Generate a complete SEO blog article using Gemini. The prompt, fact checks
// and length correction live in ./blog so they can be tested on their own.
export async function generateBlogWithGemini(
  input: BlogInput
): Promise<BlogArticle> {
  return createBlogArticle(input, (prompt) =>
    generateWithGemini(prompt, {
      json: true,
      // Optional: try a stronger model for blogs without changing code.
      model: process.env["GEMINI_BLOG_MODEL"],
    }),
  );
}

// Generate SEO keywords using Google Gemini.
export async function generateKeywordsWithGemini(
  input: BlogInput
): Promise<KeywordRow[]> {
  const prompt = `
You are an expert SEO keyword research strategist.

Generate 15 relevant SEO keyword suggestions using these details:

Business name: ${input.businessName}
Industry: ${input.industry}
Product or service: ${input.product}
Target audience: ${input.audience}
Location: ${input.location}
Main topic: ${input.topic}

Return ONLY valid JSON. Do not include Markdown code fences.

Use this exact structure:

[
  {
    "keyword": "example keyword",
    "type": "Primary",
    "intent": "Commercial",
    "reason": "Why this keyword is relevant",
    "volume": 1000,
    "difficulty": 45
  }
]

Requirements:
- Generate exactly 15 relevant and distinct keywords.
- Include Primary, Secondary and Long-tail keywords.
- Use only these types: Primary, Secondary, Long-tail.
- Use only these intents: Informational, Commercial, Transactional, Navigational.
- Classify search intent based on the likely user's search purpose.
- Explain briefly why each keyword is relevant.
- Consider the target audience, industry and location.
- Avoid irrelevant keywords and keyword variations that are nearly identical.
- Include a reasonable mix of short and long-tail keywords.
- Volume must be a non-negative integer representing an indicative AI-generated estimate of monthly searches.
- Difficulty must be a number between 0 and 100 representing an indicative AI-generated SEO competition estimate.
- Do not claim that volume or difficulty figures are verified Google Keyword Planner or third-party tool metrics.
- Return only valid JSON.
`;

  const result = await generateWithGemini(prompt);

  try {
    const parsedResult = JSON.parse(result);

    return keywordSchema.parse(parsedResult);
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error("Gemini returned invalid keyword JSON. Please try again.");
    }

    if (error instanceof z.ZodError) {
      const details = error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("; ");

      throw new Error(
        `Gemini returned an invalid keyword structure: ${details}`
      );
    }

    throw new Error(
      "Failed to process generated keywords. Please try again."
    );
  }
}
// Generate SEO content clusters using Google Gemini.

export async function generateClusterWithGemini(
  input: BlogInput
): Promise<ContentCluster> {
  const prompt = `
You are an expert SEO content strategist.

Create a complete topical content cluster using these details:

Business name: ${input.businessName}
Industry: ${input.industry}
Product or service: ${input.product}
Target audience: ${input.audience}
Location: ${input.location}
Main topic: ${input.topic}

IMPORTANT: Treat the information above as the ONLY verified business information.

Return ONLY valid JSON. Do not include Markdown code fences.

Use this exact structure:

{
  "pillar": {
    "title": "Pillar page title",
    "keyword": "Main target keyword",
    "description": "Description of the comprehensive pillar page"
  },
  "supporting": [
    {
      "title": "Supporting article title",
      "keyword": "Target keyword",
      "intent": "Informational"
    }
  ]
}

Requirements:
- Generate exactly 10 supporting articles.
- The pillar page must comprehensively cover the main topic.
- Each supporting article must explore a distinct subtopic.
- Avoid repetitive or nearly identical article ideas.
- Use relevant keywords naturally.
- Consider the business industry, target audience and location where relevant.
- Include a balanced mix of Informational, Commercial, Transactional and Navigational intents where genuinely relevant.
- Use only these intent values: Informational, Commercial, Transactional, Navigational.
- Keep article titles clear, useful and SEO-friendly.

STRICT BUSINESS FACT RULES:
- Never invent business services, products, prices, offers, facilities or capabilities.
- Never invent an exact business address, contact details, opening hours or delivery areas.
- Never claim that the business offers eggless products, customisation, delivery or online ordering unless explicitly stated in the input.
- Do not generate business-specific menu, price-list or service-availability articles unless those details are explicitly provided.
- Do not create navigational articles asking for the business address or contact details when they have not been supplied.
- You may generate general educational articles related to the industry and product.
- You may use the supplied location naturally in relevant local SEO keywords, but do not invent specific local business facts.
- When business-specific information is unavailable, prefer useful general topics over unsupported claims.
- Do not make assumptions just to achieve a particular search intent.
- Do not use the business name in supporting article titles or keywords unless the article is about a fact explicitly confirmed in the input.
- Never generate online ordering, booking, purchasing or delivery topics unless that capability is explicitly confirmed.
- Never generate business menu, product availability or pricing topics unless those details are explicitly supplied.
- Never generate navigational topics about finding, visiting or contacting the business unless the relevant details are explicitly supplied.
- If these restrictions make a search intent unsuitable, use Informational intent instead.
- Prefer educational topics that provide value without requiring unverified business information.
- Treat the business name as identification only, not proof of any specific product, service or business offering.
- Do not include the business name in any supporting article title or target keyword.
- Do not generate Navigational articles unless a verified business website, page or destination is explicitly supplied.
- When no verified navigational destination exists, use Informational intent instead.

Return exactly 10 supporting articles and ensure the output follows the JSON structure.
`;

  const result = await generateWithGemini(prompt);

  try {
    const parsedResult = JSON.parse(result);

    return contentClusterSchema.parse(parsedResult);
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error("Gemini returned invalid cluster JSON. Please try again.");
    }

    if (error instanceof z.ZodError) {
      const details = error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("; ");

      throw new Error(
        `Gemini returned an invalid content cluster structure: ${details}`
      );
    }

    throw new Error(
      "Failed to process the generated content cluster. Please try again."
    );
  }
}




 // Generate SEO internal linking suggestions using Google Gemini.
export async function generateLinksWithGemini(
  cluster: ContentCluster
): Promise<LinkSuggestion[]> {
  const prompt = `
You are an expert SEO internal linking strategist.

Create an internal linking plan for the following content cluster.

PILLAR ARTICLE:
Title: ${cluster.pillar.title}
Main keyword: ${cluster.pillar.keyword}
Description: ${cluster.pillar.description}

SUPPORTING ARTICLES:
${cluster.supporting
  .map(
    (article, index) =>
      `${index + 1}. Title: ${article.title}
Keyword: ${article.keyword}
Intent: ${article.intent}`
  )
  .join("\n")}

Generate exactly 19 internal linking suggestions:

1. Each of the 10 supporting articles must link to the pillar article.
2. Generate 9 additional lateral links between consecutive supporting articles.
3. Every source and target must match an actual article title supplied above.
4. Never create links to articles outside this cluster.
5. The source and target must be different articles.
6. Use natural, descriptive anchor text relevant to the target article.
7. Avoid generic anchor text such as "click here" or "read more".
8. Each reason must briefly explain why the link is useful to readers and relevant to the content.
9. Avoid repetitive anchor text and identical reasoning.
10. Do not invent article titles or modify the supplied titles.

Return ONLY valid JSON without Markdown code fences.

Use this exact structure:

[
  {
    "source": "Exact source article title",
    "target": "Exact target article title",
    "anchor": "Natural anchor text",
    "reason": "Reason for this internal link"
  }
]

Ensure that:
- There are exactly 19 objects.
- All 10 supporting articles link to the pillar.
- The 9 lateral links follow the supplied supporting article order.
- All four fields are non-empty strings.
`;

  const result = await generateWithGemini(prompt);

  try {
    const parsedResult = JSON.parse(result);

    return linkSuggestionsSchema.parse(parsedResult);
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(
        "Gemini returned invalid internal linking JSON. Please try again."
      );
    }

    if (error instanceof z.ZodError) {
      const details = error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("; ");

      throw new Error(
        `Gemini returned an invalid internal linking structure: ${details}`
      );
    }

    throw new Error(
      "Failed to process internal linking suggestions. Please try again."
    );
  }
}

// Generate local SEO content using Google Gemini.
export async function generateLocalSeoWithGemini(
  input: LocalSeoInput
): Promise<LocalSeoPack> {
  const prompt = `
You are an expert local SEO content strategist.

Generate a local SEO content pack using these details:

Business name: ${input.businessName || "Not provided"}
Service: ${input.service}
City: ${input.city}
State: ${input.state}
Country: ${input.country}

Return ONLY valid JSON without Markdown code fences.

Use this exact structure:

{
  "title": "Local SEO landing page title",
  "landingCopy": "Location-specific landing page content",
  "metaDescription": "SEO meta description under 160 characters",
  "faqs": [
    {
      "q": "Frequently asked question",
      "a": "Helpful and accurate answer"
    }
  ]
}

Requirements:
- Generate one SEO-friendly landing page title.
- Write natural, useful and original landing page copy.
- Include the service and location naturally.
- Keep the meta description within 160 characters.
- Generate exactly 4 relevant local SEO FAQs.
- Each FAQ must contain a question and a helpful answer.
- Avoid keyword stuffing.

STRICT BUSINESS FACT RULES:
- Treat only the supplied information as verified business information.
- Never invent business experience, achievements, certifications, awards, reviews or ratings.
- Never invent prices, discounts, free consultations or guarantees.
- Never claim that the business has an office or physical presence in the supplied city unless explicitly confirmed.
- Never invent opening hours, contact details, customer numbers or service coverage.
- Do not claim that the business offers additional services beyond the supplied service.
- Do not invent delivery, online booking or other facilities.
- Do not make unsupported claims such as "best", "top-rated", "leading" or "trusted".
- Do not invent timelines or promises about starting or completing services.
- For questions about pricing or availability, explain that users should contact the business for accurate details.
- If business-specific details are unknown, provide general, helpful information instead.
- Use the supplied city, state and country accurately.
- Do not repeat the same keywords unnaturally.

Ensure all required JSON fields are present and correctly formatted.
Return only valid JSON.
`;

  const result = await generateWithGemini(prompt);

  try {
    const parsedResult = JSON.parse(result);

    return localSeoSchema.parse(parsedResult);
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(
        "Gemini returned invalid Local SEO JSON. Please try again."
      );
    }

    if (error instanceof z.ZodError) {
      const details = error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("; ");

      throw new Error(
        `Gemini returned an invalid Local SEO structure: ${details}`
      );
    }

    throw new Error(
      "Failed to process Local SEO content. Please try again."
    );
  }
}

// Generate a 30-day SEO content calendar using Google Gemini.

export async function generateCalendarWithGemini(
  input: BlogInput
): Promise<ContentCalendarRow[]> {
  const startDate = new Date();
  startDate.setHours(0, 0, 0, 0);

  const startDateString = [
  startDate.getFullYear(),
  String(startDate.getMonth() + 1).padStart(2, "0"),
  String(startDate.getDate()).padStart(2, "0"),
].join("-");

  const prompt = `
You are a senior SEO strategist specializing in content planning.

Create a high-quality 30-day SEO content calendar.

BUSINESS DETAILS:
Business name: ${input.businessName}
Industry: ${input.industry}
Product or service: ${input.product}
Target audience: ${input.audience}
Location: ${input.location}
Main topic: ${input.topic}

START DATE: ${startDateString}

Return ONLY valid JSON. Do not include Markdown or explanations.

REQUIRED JSON STRUCTURE:
[
  {
    "day": 1,
    "date": "YYYY-MM-DD",
    "topic": "Article topic",
    "keyword": "Target SEO keyword",
    "intent": "Informational",
    "priority": "High"
  }
]

STRICT REQUIREMENTS:

1. CALENDAR STRUCTURE
- Generate exactly 30 entries.
- Day numbers must be sequential from 1 to 30.
- Day 1 must use the supplied start date.
- Each following date must increase by exactly one calendar day.
- Do not skip or duplicate days or dates.

2. TOPIC QUALITY
- Every one of the 30 topics must be genuinely unique.
- Do not repeat the same topic with slightly different wording.
- Do not repeat a pillar topic multiple times.
- Create a balanced mix of:
  educational guides,
  practical how-to articles,
  comparisons,
  industry insights,
  problem-solving articles,
  use cases,
  commercial evaluation topics,
  relevant local topics when location is supplied.
- Make every topic specific and useful to the target audience.
- Avoid generic filler topics.
- Use grammatically correct English.
- Use correct articles such as "a" and "an".
- Do not use outdated years in titles. Use a year only when it is relevant and current.

3. KEYWORD QUALITY
- Give each article its own relevant primary keyword.
- Keywords must closely match the article topic.
- Avoid repeating the same keyword.
- Avoid generating unrelated generic keywords.
- Prefer realistic search phrases that users might actually search for.
- Do not claim that search volume or keyword difficulty has been verified.

4. SEARCH INTENT
Choose the most appropriate intent for each article:
- Informational: learning, explanations, guides and tutorials.
- Commercial: comparisons, reviews and evaluation before purchase.
- Transactional: users ready to purchase or request a service.
- Navigational: users searching for a specific known brand or website.

Do not randomly rotate search intents.
The intent must genuinely match the article topic.

5. PRIORITY
- High: Important pillar content, high-value topics and strong business relevance.
- Medium: Supporting educational and topical content.
- Low: Secondary or supplementary topics.
- Use a sensible distribution. Do not assign priorities randomly.

6. BUSINESS ACCURACY
- Do not invent services, products, prices, offers, awards, results or business capabilities.
- Do not invent case studies or performance claims such as "3x growth in 90 days".
- Do not assume online ordering, delivery, booking or physical presence.
- Do not make unsupported claims about the business.
- If business-specific information is unavailable, prefer general educational topics.

7. FINAL VALIDATION
Before returning JSON, verify:
- Exactly 30 entries exist.
- All 30 day numbers are unique and sequential.
- All 30 dates are sequential.
- All 30 topics are meaningfully different.
- All 30 keywords are relevant and non-repetitive.
- Every intent and priority belongs to the allowed values.
- No unsupported business claims are included.

Return ONLY the JSON array.
`;

  const result = await generateWithGemini(prompt);

  try {
   const parsedResult = JSON.parse(result);
const calendar = contentCalendarSchema.parse(parsedResult);

const expectedStartDate = new Date(`${startDateString}T00:00:00.000Z`);

calendar.forEach((row, index) => {
  const expectedDate = new Date(expectedStartDate);
  expectedDate.setUTCDate(expectedDate.getUTCDate() + index);

  const expectedDateString = expectedDate.toISOString().slice(0, 10);

  if (row.date !== expectedDateString) {
    throw new Error(
      `Invalid date at Day ${index + 1}. Expected ${expectedDateString}, received ${row.date}.`
    );
  }
});

return calendar;
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(
        "Gemini returned invalid Content Calendar JSON. Please try again."
      );
    }

    if (error instanceof z.ZodError) {
      const details = error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("; ");

      throw new Error(
        `Gemini returned an invalid Content Calendar structure: ${details}`
      );
    }

    if (error instanceof Error) {
  throw error;
}

throw new Error(
  "Failed to process the Content Calendar. Please try again."
);
  }
}

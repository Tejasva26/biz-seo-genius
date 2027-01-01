import { afterEach, describe, expect, it, vi } from "vitest";
import { generateBlogWithGemini } from "@/lib/gemini.server";
import { draft, fakeModel, input } from "./fixtures";

vi.spyOn(console, "info").mockImplementation(() => {});

// Runs the real server function and Google SDK; only the network is replaced.
describe("Gemini integration", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("requests JSON from the configured model and returns a checked article", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    const model = fakeModel({ drafts: [draft(6, 4)] });
    const requests: { url: string; body: { generationConfig: { responseMimeType: string }; contents: { parts: { text: string }[] }[] } }[] = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      requests.push({ url: String(url), body });
      const text = await model.generate(body.contents[0].parts[0].text);
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), {
        headers: { "content-type": "application/json" },
      });
    });

    const article = await generateBlogWithGemini({ ...input, wordCount: 1000 });

    expect(article.wordCount).toBe(1000);
    expect(requests).toHaveLength(2); // draft, then audit
    expect(requests[0]!.url).toContain("gemini-3.5-flash-lite");
    expect(requests[0]!.body.generationConfig.responseMimeType).toBe("application/json");
  });
});

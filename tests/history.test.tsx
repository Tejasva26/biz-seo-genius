// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { BlogHistory } from "@/components/seo/BlogHistory";

const article = {
  seoTitle: "t", metaDescription: "m", slug: "old-post", h1: "An older saved post", wordCount: 12,
  sections: [{ h2: "One", h3: [] }], faqs: ["Q?"], cta: "Go.", intro: "Intro.",
  body: [{ heading: "One", paragraphs: ["### Part", "Text."] }],
  faqAnswers: [{ q: "Q?", a: "A." }], conclusion: "End.",
};

describe("existing blog history and download", () => {
  it("lists a saved blog, opens it and downloads it as Markdown", async () => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    localStorage.setItem(
      "rankforge_blog_history_v1:",
      JSON.stringify([{ id: "b1", date: "", article }]),
    );
    let blob: Blob | undefined;
    URL.createObjectURL = (value) => ((blob = value as Blob), "blob:test");
    URL.revokeObjectURL = () => {};
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const onOpen = vi.fn();
    const host = document.body.appendChild(document.createElement("div"));

    await act(async () => createRoot(host).render(<BlogHistory onOpen={onOpen} onDelete={vi.fn()} />));
    expect(host.textContent).toContain("An older saved post");

    const buttons = host.querySelectorAll("button");
    act(() => buttons[0]!.click());
    expect(onOpen).toHaveBeenCalledWith(article);

    act(() => host.querySelector<HTMLButtonElement>('[aria-label^="Download"]')!.click());
    const markdown = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.readAsText(blob!);
    });
    expect(markdown).toContain("# An older saved post\n\nIntro.\n\n## One\n\n### Part\n\nText.");
    expect(markdown).toContain("**Q?**\nA.");
  });
});

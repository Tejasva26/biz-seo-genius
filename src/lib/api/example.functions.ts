// Server functions: the only way the browser can reach the AI generators.
// Each one validates its input and hides internal error details.
import { createServerFn } from "@tanstack/react-start";
import type { z } from "zod";

import { safely } from "../errors";
import { blogSchema, briefSchema, clusterRequestSchema, localSchema, parseInput } from "../schemas";

type Brief = z.infer<typeof briefSchema>;
type BlogRequest = z.infer<typeof blogSchema>;
type LocalInput = z.infer<typeof localSchema>;
type ClusterRequest = z.infer<typeof clusterRequestSchema>;

const validateBrief = (data: Brief) => parseInput<Brief>(briefSchema, data);

export const generateBlog = createServerFn({ method: "POST" })
  .validator((data: BlogRequest) => parseInput<BlogRequest>(blogSchema, data))
  .handler(({ data }) =>
    safely("blog", async () => {
      const { generateBlogWithGemini } = await import("../gemini.server");
      return generateBlogWithGemini(data);
    }),
  );

export const generateKeywords = createServerFn({ method: "POST" })
  .validator(validateBrief)
  .handler(({ data }) =>
    safely("keywords", async () => {
      const { generateKeywordsWithGemini } = await import("../gemini.server");
      return generateKeywordsWithGemini(data);
    }),
  );

export const generateClusterAI = createServerFn({ method: "POST" })
  .validator(validateBrief)
  .handler(({ data }) =>
    safely("cluster", async () => {
      const { generateClusterWithGemini } = await import("../gemini.server");
      return generateClusterWithGemini(data);
    }),
  );

export const generateLinkingAI = createServerFn({ method: "POST" })
  .validator(validateBrief)
  .handler(({ data }) =>
    safely("linking", async () => {
      const { generateClusterWithGemini, generateLinksWithGemini } =
        await import("../gemini.server");
      return generateLinksWithGemini(await generateClusterWithGemini(data));
    }),
  );

export const generateLinksForClusterAI = createServerFn({ method: "POST" })
  .validator((data: ClusterRequest) => parseInput<ClusterRequest>(clusterRequestSchema, data))
  .handler(({ data }) =>
    safely("pack-linking", async () => {
      const { generateLinksWithGemini } = await import("../gemini.server");
      return generateLinksWithGemini(data.cluster);
    }),
  );

export const generateLocalSeoAI = createServerFn({ method: "POST" })
  .validator((data: LocalInput) => parseInput<LocalInput>(localSchema, data))
  .handler(({ data }) =>
    safely("local", async () => {
      const { generateLocalSeoWithGemini } = await import("../gemini.server");
      return generateLocalSeoWithGemini(data);
    }),
  );

export const generateCalendarAI = createServerFn({ method: "POST" })
  .validator(validateBrief)
  .handler(({ data }) =>
    safely("calendar", async () => {
      const { generateCalendarWithGemini } = await import("../gemini.server");
      return generateCalendarWithGemini(data);
    }),
  );

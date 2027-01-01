import { defineConfig } from "vitest/config";
import base from "./vitest.config";

// Real Gemini calls. Run with: npm run eval:blog
export default defineConfig({
  ...base,
  test: { include: ["tests/live/*.live.ts"], testTimeout: 600_000 },
});

import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Kept separate from vite.config.ts so tests do not load the app's build plugins.
export default defineConfig({
  resolve: {
    alias: {
      "@tanstack/react-start/server-only": fileURLToPath(
        new URL("./tests/server-only.stub.ts", import.meta.url),
      ),
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  esbuild: { jsx: "automatic" },
  test: { include: ["tests/*.test.{ts,tsx}"] },
});

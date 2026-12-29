import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": here("."),
      // Next.js provides this package. Outside Next.js it needs a stand-in.
      "server-only": here("node_modules/next/dist/compiled/server-only/empty.js"),
    },
  },
  test: { environment: "node", include: ["tests/**/*.test.ts"] },
});

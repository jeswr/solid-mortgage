// AUTHORED-BY Claude Opus 5.5
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { mortgageAliases } from "@mortgage/content/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { offlinePage } from "./src/offline.tsx";
import { writeStaticPages } from "./src/static-pages.ts";

/** The app's URL segment; tools/build-site.mjs copies dist/ to the site's /<slug>/. */
export const SLUG = "welcome";

export default defineConfig({
  base: `/${SLUG}/`,
  build: { outDir: "dist", emptyOutDir: true, sourcemap: true },
  plugins: [
    react(),
    {
      apply: "build",
      writeBundle: () => {
        const dir = join(import.meta.dirname, "dist");
        writeStaticPages(dir);
        writeFileSync(join(dir, "offline.html"), offlinePage());
      },
      name: "welcome:static-pages",
    },
  ],
  // The guided tour loads the seed: the pinned @jeswr/solid-vc build imports Node modules, and
  // vc-kit ships browser stand-ins.
  resolve: { alias: mortgageAliases() },
  test: {
    environment: "jsdom",
    include: ["test/**/*.test.{ts,tsx}"],
    restoreMocks: true,
  },
});

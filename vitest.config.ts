import { defineConfig } from "vitest/config";
import { pinnedCrs } from "./tools/pinned-crs.ts";

export default defineConfig({
  test: {
    clearMocks: true,
    env: { CRS_PATH: pinnedCrs() },
    environment: "node",
    include: ["test/**/*.test.{js,mjs,cjs,jsx,ts,mts,cts,tsx}"],
    restoreMocks: true,
  },
});

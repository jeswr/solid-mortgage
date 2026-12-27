# SLOW-COMMANDS.md

| Command | Cold | Warm | Notes |
|---|---|---|---|
| `pnpm run test:e2e:site` | – | ~8 min, then ~10 min | Builds the site, runs the root acceptance suite against `dist/`, then the four longest app suites (`tools/e2e.mjs`). With Playwright options it runs only the acceptance suite |

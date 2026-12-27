<!-- AUTHORED-BY Claude Opus 5.5 -->

# docs/sales — the EDMA sales enablement pack

Internal drafts for EDMA's engagement team, pending legal review (sm-5q2). The pack and its
status: [`PLAN.md`](PLAN.md). These documents name real organizations; that is allowed in
`docs/` and never in the apps or `dist/` (`pnpm run check:insignia`).

| File | PLAN item |
|---|---|
| [`master-narrative.md`](master-narrative.md) | 1. Pitch narrative and presenter script (24-step guided path) |
| [`benefits-one-sheet.md`](benefits-one-sheet.md) | 2. The numbers, cited |
| [`one-pagers/`](one-pagers/README.md) | 3. One page per organization, with screenshots in `one-pagers/img/` |
| [`outreach-plan.md`](outreach-plan.md) | 4. Contacts, sequencing, emails, objections; §1.1 lists the videos and the live site (5a, 8) |
| [`technical-faq.md`](technical-faq.md), [`fibo-mismo-binding.md`](fibo-mismo-binding.md) | 6. Architecture brief, FAQ and the binding table |
| [`partner-proposal-template.md`](partner-proposal-template.md) | 7. Partner-phase proposal template |

## Re-capturing the one-pager screenshots

The images in `one-pagers/img/` are taken from the built site by
[`scripts/capture-screenshots.spec.ts`](scripts/capture-screenshots.spec.ts): it walks the
mortgage guided path (and the business-onboarding path for the register) with "Do it for me",
from fresh demo data, and saves a 1200×720 view at device scale 2 when each listed step is done,
Solid Lens included. Each PNG is kept under 400 KB (re-encoded with rounded color channels when
the browser's own PNG is larger). From the repository root:

```sh
pnpm run build
pnpm exec playwright test -c docs/sales/scripts/playwright.config.ts --trace off
```

Add `--update-snapshots=none` to compare the live screens with the saved images without
replacing them. Both runs check the two sources Castellan reads in step 10 and confirm that
autopay stays off when Alex connects Marigold in step 21.

The config serves `dist/` with `tools/serve-dist.mjs` on a free loopback port and reuses the
acceptance suite's walker (`e2e/support/walk.ts`). The step each image comes from is in the
script's `MORTGAGE_SHOTS` and `KYB_SHOTS` tables and in each image's caption.

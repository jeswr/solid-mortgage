<!-- AUTHORED-BY Claude Fable 5 -->

# AGENTS.md — solid-mortgage

> A README for coding agents. `CLAUDE.md` is a symlink to this file. Inherits the suite-wide
> conventions (see `solid-sdk/AGENTS.md` and `prod-solid-server/AGENTS.md` for the canonical
> set); this file adds only what is specific to this showcase monorepo.

## What this is

The **Solid mortgage demo**: one static site on which thirteen fictional organisation apps run a
US purchase-mortgage journey against pods that live in the visitor's browser (sparq's wasm Solid
server in a service worker). No server, no identity provider: sign-in is simulated, access
control is real. Decision of record: [`decisions/0017-static-rebuild.md`](decisions/0017-static-rebuild.md),
which summarises the rebuild design (`docs/rebuild/design.md`) and its lane plan (`docs/rebuild/build-plan.md`).
Research grounding lives in `docs/research/`; autonomous decisions in `decisions/<nnnn>-<slug>.md`.

## Non-negotiable conventions

1. **Stack**: TypeScript, React 19, Vite (one build per app, `base: "/<slug>/"`), pnpm
   workspaces (`packages/*`, `apps/*`, `content`) + Turbo, Biome, Vitest, Playwright. No Next.js
   (only `apps/vocab`, a separate Vercel project, still uses it). Never hardcode ports.
2. **RDF discipline (STRICT)**: all RDF through `@solid/object` + `@rdfjs/wrapper` typed
   accessors; fetch+parse via `@jeswr/fetch-rdf`; serialise with `n3.Writer`. Never hand-parse
   or string-concat `.acl` documents: use the access-control wrappers. SHACL shapes validate
   all written data. Records and terms are declared in Concord: `vocab/mort*.ttl` is a pinned
   release and most of `packages/data-model/shapes/` is built from it, so never edit either by
   hand (decision 0018; steps in `packages/data-model/shapes/README.md`).
3. **No minted IRIs**: only real, dereferenceable namespaces (FIBO, schema.org, W3C VC, DPV,
   ODRL, …) or blank nodes; project terms go in the `mort` ontology (`vocab/mort.ttl`), published at
   `https://solid-mortgage-vocab.vercel.app/mort#`. `pnpm run lint:iris` checks that every IRI
   dereferences, or was verified within 120 days per `tools/iri-verified.json`.
4. **Pod server**: `@sparq-org/solid-server@0.1.8` from npm (its `./wasm` export), never the
   Community Solid Server. Gaps go upstream to `sparq-org/sparq`, not worked around silently.
5. **Fictional organisations only**: every organisation and person is fictional
   (`content/orgs.ts`). Every route of every app, including not-found pages, renders
   `<TrustBanner />` from `@mortgage/demo-kit/trust` and ships `noindex`; each app sets its own
   `<title>`, favicon and `theme-color`. `pnpm run check:insignia` bans regulatory insignia and
   every real organisation named in `docs/` (roster: `tools/insignia-roster.mjs`) from app
   source and from the built `dist/`.
6. **Anti-template**: each app is its own package with its own tokens, self-hosted
   open-licence font, layout archetype and voice (design.md §b.2). Shared code is limited to the
   engine packages, `demo-kit`, `data-model`, `vc-kit` and headless primitives.
7. **Review**: roborev reviews every commit (`.roborev.toml`). Read verdicts and address findings.
8. **Commits**: unsigned, author `Jesse Wright <63333554+jeswr@users.noreply.github.com>`,
   `Co-Authored-By:` trailer naming the generating model; new files carry an `AUTHORED-BY`
   marker. Codex (GPT 6.2 Sol) work follows `build-plan.md` §3: it never owns its own acceptance
   tests, nor access-control, credential or proof code.
9. **Skills routing (mandatory)**: before building a Solid surface, read the matching solid-sdk
   skill and any `packages/<pkg>/SKILL.md` (for the trust banner:
   `solid-sdk/packages/solid-showcase-kit/SKILL.md`). Verify library APIs against the installed
   dist, not memory.

## Supply chain

`.npmrc`: `ignore-scripts=true`. CI installs with `pnpm install --frozen-lockfile`. Before adding
any dependency run `node guardrails/scripts/check-packages.mjs <name>`. Only lanes L0 and L4 add
dependencies (one root lockfile); every dependency stage 1 and 2 lanes need is already declared
in their package manifests. `@jeswr` packages not on npm are vendored as packed tarballs in
`vendor/` by `node tools/vendor-sdk.mjs <path-to-solid-sdk>` (never edit `vendor/` by hand).

## Layout

```
apps/<slug>/          one Vite + React app per organisation (13) plus welcome; slugs in demo-kit
apps/_template/       the starting point for an app: copy its files, keep the app's manifest
apps/feedback/        the feedback page (interview or questionnaire); banner links reach it
packages/feedback/    feedback guide, validation, records; ./server holds the API handlers
api/feedback/         Vercel functions (status, turn, audio, submit); env vars: packages/feedback/README.md
apps/vocab/           the mort vocabulary site (its own Vercel project; do not move it)
packages/demo-kit/    registry types, appUrl(), demo calendar, trust wiring, contract types
packages/pod-runtime/ in-browser pods (lane L1)      packages/tour/, packages/lens/ (lane L2)
packages/data-model/  vocab bindings, SHACL shapes, typed wrappers
packages/vc-kit/      issue, verify, status, re-issue, threshold proof (security-critical)
content/orgs.ts       the organisation registry; content/<demo>/ holds seed, tour and copy
e2e/                  acceptance suite (lane T1), run against dist/ by playwright.config.ts
tools/                build-site, serve-dist, site-routes (generates vercel.json),
                      vercel-ignore, vendor-sdk, lint-iris, check-insignia, check-mort-terms
vocab/                the pinned Concord release: mort.ttl, mort.shacl.ttl, concord.json
vendor/               packed @jeswr tarballs not on npm (showcase-kit, app-shell)
video/                recorder and narration (lane V1)
```

## Building, serving, gating

- `pnpm run build` builds every app (Turbo, dependencies first) and assembles `dist/`
  (`dist/<slug>/`, `dist/pods-sw.js` from pod-runtime, `dist/agents/<slug>.js` from each app's
  `src/agent.ts`, `dist/video/`). `pnpm run preview` serves it with production routing.
- `vercel.json` is generated: change routing in `tools/site-routes.mjs`, then
  `node tools/site-routes.mjs --write`. A test fails on drift.
- `pnpm run gate` = lint, vocab and shape checks, build, insignia check, typecheck, tests.
  `pnpm run test:e2e` adds the Playwright suites (root `e2e/` and each app's `e2e/`).
- Package `lint` scripts call the root's `biome`. `pnpm --filter <pkg> run lint` and
  `pnpm exec turbo run lint` cannot find it (`biome: not found`); lint through a root script
  (`pnpm run lint`) or with `PATH="$PWD/node_modules/.bin:$PATH"` set at the root.
- Cross-app links always go through `appUrl(slug, path, params)`; never write `/lender/…` by hand.
- `/wallet/prove` and `/wallet/lending/prove` are the only routes with cross-origin isolation
  headers; reach them with a full navigation, not a client-side route change.

## Lanes

Lanes and their paths are in `build-plan.md` §2. A lane edits only its own paths; if it needs a
change elsewhere it stops and reports. The contract types in
`packages/demo-kit/src/contracts/` (`PodEvent`, `AppNote`, `LensEntry`, `TourStep`) are copied
from design.md §d.2 and §d.6: import them, never redefine them. A demo other than the mortgage
adds to an existing app only under `apps/<slug>/src/sections/<demo>/`, registered in that app's
`src/sections/index.ts`.

## Task tracking — beads

[beads](https://github.com/gastownhall/beads) (`bd`, prefix `sm-`) is the source of truth for
all work in this repo; the JSONL in `.beads/` is committed. Rules:

- **Run `bd` only from the repo root checkout** — never from inside a worktree (a
  worktree-local `.beads/` forks the JSONL).
- **PR branches must not carry `.beads/` changes** — tracker commits land directly on main
  (the established chore-commit pattern); before opening a PR, `git checkout origin/main --
  .beads/` on the branch if it drifted. Branch-carried JSONL is the #1 merge-conflict source.
- **Claim before working** (`bd update <id> --claim`), close when merged (`bd close <id>`),
  `bd sync` before ending a session.
- **File follow-ups as beads, never TODOs**: any discovered task, bug, or deferred improvement
  → `bd create "<title>" -d "<why + acceptance>" --deps discovered-from:<current-id>`; label
  `needs:user` when a human action gates it; label `surface:<path>` so the drain can schedule
  it without collisions (one bead per surface in flight).
- **Epics are containers** — dispatch their ready children, never the epic itself.
- **Context and memory**: `bd prime` prints the command reference; keep project memory with
  `bd remember`, never in memory files. Do not run `bd setup`: it appends managed blocks whose
  commit and push policy contradicts "Landing the Plane" below, which is the policy here.

## Autonomous drain

`.claude/workflows/drain-ready-beads.js` (run with `Workflow({ name: "drain-ready-beads" })`)
drains the `bd ready` frontier without the lead session hand-dispatching: filter →
persona-routed implement agents in isolated worktrees → PR → adversarial verify → merge clean
PRs + close beads, in waves until dry. `scripts/drain-daemon.sh` is the headless entry point
(`nohup scripts/drain-daemon.sh >/dev/null 2>&1 &`; logs at `.beads/drain.log`) so the
frontier keeps draining with no session available. Safety rails: `needs:user`/epics/in-flight
excluded, one bead per surface, security surfaces never auto-merged, follow-ups filed as beads.

## Landing the Plane (Session Completion)

**When ending a work session**, you MUST complete ALL steps below. Work is NOT complete until `git push` succeeds.

**MANDATORY WORKFLOW:**

1. **File issues for remaining work** - Create issues for anything that needs follow-up
2. **Run quality gates** (if code changed) - Tests, linters, builds
3. **Update issue status** - Close finished work, update in-progress items
4. **PUSH TO REMOTE** - This is MANDATORY:
   ```bash
   git pull --rebase
   bd sync
   git push
   git status  # MUST show "up to date with origin"
   ```
5. **Clean up** - Clear stashes, prune remote branches
6. **Verify** - All changes committed AND pushed
7. **Hand off** - Provide context for next session

**CRITICAL RULES:**
- Work is NOT complete until `git push` succeeds
- NEVER stop before pushing - that leaves work stranded locally
- NEVER say "ready to push when you are" - YOU must push
- If push fails, resolve and retry until it succeeds
- An explicit user or orchestrator instruction not to commit or push wins over this protocol.

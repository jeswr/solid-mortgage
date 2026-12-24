<!-- AUTHORED-BY Claude Opus 5.5 -->

# video

The narrated demo videos (lane V1, build-plan.md §2): a recorder that turns each demo's script
into a 1080p MP4 with captions and chapters, recorded against the built static site. Ported from
the Solid Suite walkthrough recorder; one generic `scenes.ts` serves every demo
(docs/rebuild/video-scripts.md, "One scenes.ts for every demo").

| Path | What it is |
|---|---|
| `<demo>/narration.md` | The script: `## Title {#scene-id}` scenes, one paragraph per clip, `[do: …]`, `[then: …]`, `[pause: s]`. Words copied from docs/rebuild/video-scripts.md; the check fails if they drift |
| `<demo>/cards.html` | Title and end cards (`[do: card <id>]`); shared styles in `stage/cards.css` |
| `<demo>/claims.json` | Each spoken total and the ledger quantity it must equal |
| `record.ts` | Check, rehearse or record one demo |
| `voice.ts` | Prepare narration takes and split them into clips |
| `publish.ts` | Re-encode recordings for the web into `published/` (committed, served by the site) |
| `scenes.ts` | The actions: `card`, `step`, `act`, `offstage`, `ring`, `press` (a `data-demo` button that is no step's action), `lens`, `ring-lens`, `chip`, `open` |
| `lib/` | Narration parser, the static check, screencast capture, the pointer and rings, the mux |
| `stage/` | The overlay injected into every page (pointer, rings, organisation chip, cross-fades) |

Demo ids: `mortgage`, `moving-house`, `business-kyb`, `small-dollar-lending`,
`medication-handover`, `small-business-loan`, `motor-claim`, `reusable-kyc`.

## Check (no browser, no voice)

```sh
pnpm run build                                   # the check reads content/dist
node --experimental-transform-types video/record.ts --check --strict [--demo <id> | --all]
pnpm exec vitest run --root video                # the same check as tests, plus negative cases
```

The check fails when a scene has no id or no spoken paragraph, an action is unknown or does not
resolve (a card that is not in `cards.html`, a step that is not in `content/<demo>/tour.ts`, an
`act` on a step with no action, a Lens view or part the Lens lacks, an organisation not in
`content/orgs.ts`), a built demo's tour step is never shown or is shown out of order, a spoken
total disagrees with its claim or with `content/` (applications and organisations in the
registry; for the mortgage's grants, the organisations G1 to G8 give access to, since the ledger
counts a grant per organisation), a number is spoken over `lens totals` with no claim, or the
words differ from docs/rebuild/video-scripts.md. A demo whose content does not
exist yet is checked against the `steps:` in its front matter, and its strict mode is off.

The recording repeats the totals check live: at `[do: lens totals]` it reads
`window.__demo.totals()` (the journey ledger the Lens computed from the pod's own events) and,
with `--strict`, fails if any claim differs. A claim on a demo's own quantity (`<demo>.<field>`,
such as `moving-house.reads`) is counted by that demo's `content/<demo>/ledger.ts` totals
function over the same log the Lens holds, the count its ledger page shows; the static check
fails if that function does not count the field.

## Record

```sh
pnpm run build
node --experimental-transform-types video/record.ts --demo mortgage --strict \
  --copy-to /path/to/also/keep/it
```

It serves `dist/` in-process with production routing (`tools/serve-dist.mjs`; or `--site <url>`
for a server already running), opens a fresh Chromium context (fresh demo data: the pods live in
that context's service worker and IndexedDB), and records 1280×720 CSS pixels at 1.5× through the
DevTools screencast. `step` deep-links to the step's page with `?tour=<demo>&step=<id>&present=1`
(or calls `window.__demo.goto` on the same page); `act` glides the pointer to the step's
`data-tour` target, clicks it, and waits until the tour marks the step done from the pod's
events. A step whose target first shows a hand-off instead of the step's own action (the
wallet's "Have Juniper Home Loans ask now" before Approve, when the request starts in another
app; the target sits in a `.handoff` card or under `[data-handoff]`) has the hand-off pressed
when the step is shown, so the request is on screen while the
narration describes it. `--rehearse` runs every action fast with no capture; `--only a,b` records
some scenes.

The recorder waits for the app (an agent, a proof, a page load) as long as it takes, so a
paragraph's clip can end well before the next one starts. It logs, per paragraph, when the clip
starts and ends, when the screen was done with it and when the next paragraph starts
(`report.json` `timeline`), and post-production (`lib/tighten.ts`) fast-forwards every silence
longer than its break: 0.15 s at normal speed after the words, the wait played in 0.25 s, then the
rest of the break at normal speed into the next paragraph. The break is 0.85 s (plus any
`[pause: s]`); the end card is held 1.5 s after the last word. One ffmpeg pass retimes the picture
and the same time map moves the clips, captions and chapters, so they stay in sync
(`report.json` `tightened` lists each wait, as recorded and as kept). A paragraph's opening `step` runs in
the break before it (`lib/ahead.ts`), so its words start over its own page, and a `[pause: s]` holds
the result of the paragraph's actions on screen before the recorder moves on. Nothing in the app is
changed for visitors, and no new voice is needed. `video/test/published.test.ts` measures the
published audio: no silence longer than 1.5 s between paragraphs (a deliberate break measures
about 1.3 s at -40 dB).

Output in `video/dist/<demo>/` (not in git; `tools/build-site.mjs` copies it to the site's
`/video/<demo>/`): `video.mp4`, `captions.vtt`, `chapters.vtt` (cue id = scene id, which the
welcome page's player seeks by), `poster.jpg`, `report.json` (duration, chapter times, the live
totals, warnings).

## Publish

`video/dist/` is archival (CRF 18) and not in git. The copy the site serves is committed in
`video/published/<demo>/` (`video.mp4`, `captions.vtt`, `chapters.vtt`, `poster.jpg`):

```sh
node --experimental-transform-types video/publish.ts --all   # re-encode dist/ for the web
```

It re-encodes the picture at CRF 28 with fast start and keeps the narration, soft captions and
chapters. `tools/build-site.mjs` copies `video/published/` to the site's `/video/`, then any local
`video/dist/` over it. The welcome page fetches nothing until a visitor presses play
(`preload="none"`, lazy poster), so the videos do not count against an app's first load.

## Voice

The voice is the one named in `voice.json` (name, ElevenLabs voice id and model), one take per
scene with the paragraphs separated by `<break time="1.8s" />`; `lexicon.json` respells
initialisms.

```sh
node --experimental-transform-types video/voice.ts text   --demo mortgage   # take texts, what is cached
node --experimental-transform-types video/voice.ts voices                   # the account's own voices
node --experimental-transform-types video/voice.ts take   --demo mortgage   # voice what is not cached
node --experimental-transform-types video/voice.ts split  --demo mortgage   # takes -> clips
```

`voices` and `take` call the ElevenLabs API with the key in `ELEVENLABS_API_KEY`. In a cloud session
whose proxy adds the key, leave that unset and set `NODE_USE_ENV_PROXY=1`. A narrator's cloned
voice is used only with that person's agreement.

A take is saved as `<voice>/raw/<scene>-<hash>.mp3`, the hash covering voice, model and text, so a
scene whose words are unchanged is never voiced again. `<voice>` defaults to `video/<demo>/voice/`
(ignored by git); pass `--voice` to both scripts and to `record.ts` to use a shared cache. A
paragraph with no clip is held for its estimated length and still captioned, so a silent draft
can be cut before the narration exists.

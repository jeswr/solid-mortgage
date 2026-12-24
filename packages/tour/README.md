<!-- AUTHORED-BY Claude Opus 5.5 -->

# @mortgage/tour

The guided-tour engine and step schema (design.md §d.6), and `mountDemo()`: the one call an app
makes to get the Solid Lens, the step card, view transitions and `window.__demo`.
Domain-neutral: the steps come from `content/<demo>/tour.ts`.

| Import | Gives you |
|---|---|
| `@mortgage/tour/mount` | `mountDemo`, `DemoRuntime`, `MountOptions`, `DemoApi` |
| `@mortgage/tour` | `TourEngine`, `validateTour`, `tourStepSchema`, `matchesPartial`, `matchesExpectation`, `completesStep`, `idbStore`, `memoryStore`, `TourCursor`, `waitForTarget`, `parseTourParams` |

## Mounting in an app

```ts
import { ORGS } from "@mortgage/content/orgs";
import { onEvent, resetDemo, setTourContext } from "@mortgage/pod-runtime";
import { mountDemo } from "@mortgage/tour/mount";

await mountDemo({
  app: "bank",
  registry: ORGS,
  holder: { name: "Alex" },                           // optional; see below
  runtime: { onEvent, resetDemo, setTourContext },   // setTourContext is optional
  tour: { demo: "<demo>", holder: "alex", steps: TOUR, sources: SOURCE_IDS, end },
  lens: { drawers, grants, recordDrawers, revokeCaveat, grantsHref, ledgerHref },
  ledger: { today, todaySource, callsToAction, compliance }, // compliance: the examiner view's obligations
});
```

Each demo names its holder: `tour.holder` is a registered `HolderId` (`@mortgage/demo-kit/holders`).
`demoHolder({ holder, tour })` (exported from `@mortgage/tour` and `/mount`) resolves the Lens's
holder: the tour's wins, a `holder.id` that disagrees with it throws, and the name defaults to the
registry's `short`. With neither it is Alex, so a mount that names no holder behaves as before.
Step `owner` fields accept any organisation slug or registered holder.

`tour.end` (`{ title, body, links: [{ label, href }] }`) is what the Lens shows once the visitor
presses Finish: the tour goes to free mode, and the card takes the step's place with facts counted
from the log. The first link is the main one, and the one a collapsed phone sheet carries. Without
`end`, Finish only goes to free mode. The title and body are shown only when every step that asks
for something was done; otherwise the card says that some steps were skipped, and keeps the links. A reload does not bring the card back.

Also put the view-transition opt-in in the app's `index.html`, so the incoming page has opted
in before it renders (mount injects it too, but only after the page has rendered, which is too
late for the page being navigated to):

```html
<style>@view-transition { navigation: auto; }</style>
```

Mount appends `<solid-lens>` to `<body>` and keeps `--solid-lens-inset-right` and
`--solid-lens-inset-bottom` on `<html>` (376/52 px for the dock, 64 px for the sheet's peek); a
low-specificity rule pads `<body>` by them. Fixed-position app chrome should use the same
variables.

## Steps

`validateTour(steps, { sources })` checks every step against the `TourStep` contract
(demo-kit) and throws `TourValidationError` listing all problems: title ≤ 8 words, body ≤ 45
words, unique ids, known app and organisation slugs, `data-tour` names in lower-case-hyphen
form, interactive steps have an `action` and a completion, `done.event` and `done.note` not
both, every `realWorld.source` known when `sources` is given. Mount validates on start.

## Completion

- A step that names `done.event` (pod event) or `done.note` (app note) completes only when a
  matching entry arrives. Patterns match partially: every named key must match; paths match
  when equal or when the entry path ends with the pattern (`/documents/a` matches
  `/pods/alex/documents/a`).
- Only a step with neither completes from a click on its `done.target` (`[data-tour=…]`) on
  its own page. Restyling an app therefore cannot break the tour.
- A live entry can complete the current step; a replayed one only if its `tour` tag names the
  current step. **Pod-runtime should tag events** with the step given to
  `setTourContext({ demo, step })`, so a step completed during a cross-app redirect is still
  recognised on the page the visitor lands on.
- A demo that writes its own starting records tags those requests
  `{ demo, step: PREPARATION_STEP }` (`"preparation"`, `x-demo-tour: <demo>:preparation` in path
  mode). They complete no step and light no chip. Untagged, they carry the step whose page did the
  preparing, and a step opened by a direct link can be ticked off by them. No step may use the id.
- `summary` steps without a completion are done when reached. The tour never advances on its
  own: Next reads "Skip" until the step is done.

## "Do it for me"

`act()` on the step's page waits (up to 10 s) for `[data-tour=<action.target>]` to exist and be
enabled, scrolls it into view, moves a visible cursor to it (no travel under reduced motion)
and calls the element's own `click()`. On another page it navigates there with `act=1`, and
mount acts on arrival.

`engine.stuck` says why a press by the card did not do the step: `no-button`, `refused` (the vault
refused something the step does not expect to be refused) or `no-answer` (`answerMs`). The card
then says so in words and offers to restart, or to try again.

## The keyboard

A step's button usually goes when it has been pressed. `focusKeeper` then moves focus to Next, and
a page opened from the card starts at the step's title. Focus is only picked up where it was
dropped (on the body, or on a disabled control): it is never taken from a field or a button.

## An app opened in the middle of another demo

The tab remembers the demo under way (`visit.ts`). The front page of an app that belongs to another
tour then starts none: the Lens says so, with a link back to the step. A `?tour=` or `?guided=1`
link, or a first visit, starts the tour as usual.

## The short route

`tour.short` in `mountDemo` lists the step ids of a shorter version, opened with `?route=short`.
Between two of them the engine runs the skipped steps with `tour.runStep(id)`, tagging what they do
with their own step, and lists them on the next card ("Done for you"). A kept step has no Skip,
because later ones rely on the visitor's own choice. Restart and `goto` wait for a run to stop
first, and a Web Lock stops two windows running the same step.

## Earlier steps that have not happened

With `tour.offerEarlier` (`true`, or a function that says which steps are relied on), the card of a step that is not done offers the earlier steps that are
neither done nor missing from `tour.runStep` (`engine.earlier`). `engine.runEarlier()` does them in
order under the same Web Lock, saves after each, then loads the step's page again. "Do it for me"
in the card does them first (`engine.doIt()`); `__demo.act()` does not. Present mode has no card,
so nothing is offered or run there. A step that fails becomes the current one and its card asks
for it by hand. A `summary` step without a completion is then done on arrival only once nothing
earlier is missing. How a demo writes its steps: design.md §d.6.

Restart forgets every demo's saved progress, because it empties every pod.

## Where the button is

When the current step's `data-tour` target is off the screen, a pill at the foot of the page says
so and goes there (`hint.ts`). The page is never scrolled for the visitor.

## URL parameters and state

`?tour=<demo>&step=<id>` deep-links; `?present=1` turns on present mode (no step card, larger
Lens type); `?tour=off` is free play; `act=1` resumes "Do it for me"; `solidLens=window` is the
popped-out Lens. State (demo, step, done set, mode) lives in IndexedDB (`solid-demo-tour`),
falling back to memory. A popped-out Lens window follows the tour over a `BroadcastChannel`.
Entries already shown on an earlier page in this tab (tracked in `sessionStorage`) replay
silently; new ones animate.

## `window.__demo`

`goto(stepId)`, `act()`, `lens(view)` (`"step" | "grants" | "not-shared" | "raw" | "ledger" | "examiner"`),
`present(on)`, `totals()` (the journey ledger totals), `state()`.

## Tests

`pnpm test`: schema, matching, engine with fake-indexeddb, and the grep gate that keeps
domain terms out of this package and `@mortgage/lens`. `pnpm test:e2e`: a three-step fictional
trail-expedition demo on three pages (`test/harness/`), run with "Do it for me" end to end,
resumed after a reload, plus modes, deep links, reduced motion and axe. The harness runtime is
a stand-in for the event contract only; it is not a pod and checks no access.

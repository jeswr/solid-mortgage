<!-- AUTHORED-BY Claude Opus 5.5 -->

# @mortgage/lens

The Solid Lens (design.md §c): a dock on every app page that shows where Solid is involved in
each step, fed only by the entries the pod runtime emits (`onEvent()`) and by app notes
(`note()`). It never creates an entry. Domain-neutral: no demo vocabulary lives here.

| Import | Gives you |
|---|---|
| `@mortgage/lens` | defines `<solid-lens>` and `<journey-ledger>`; exports both classes, `renderLedger`, and everything in `./model` |
| `@mortgage/lens/model` | the DOM-free fold (`LensModel`), sentences (`describe`), ledger arithmetic (`computeLedger`, `computeTotals`, `ledgerCsv`), the examiner view (`examine`, `registerCsv`, `matchesEvidence`), provenance history (`resourceHistory`), path helpers |

Apps normally get the Lens through `@mortgage/tour/mount`, not directly.

## `<solid-lens>`

```ts
import "@mortgage/lens";
const lens = document.createElement("solid-lens");
document.body.append(lens);
lens.configure({ registry: ORGS, holder: { id: "alex", name: "Alex" }, app: "bank", drawers, grants });
const stop = onEvent((entry) => lens.push(entry), { replay: true });
```

- `configure(config)` resets the log. `LensConfig` (src/types.ts): `registry`, `holder`
  (`{ id?, name? }`: the registered holder whose pod is the cabinet, default `alex`; `name`
  defaults to the registry's `short`; an unregistered id throws. Other holders appear on the map
  like organisations when they reach this pod, and their pods' ACLs never become this holder's
  grants; what they do in their own pods is ignored), `app`
  (drawn larger on the map), `drawers` (cabinet order and plain-word labels), `grants` (policy
  handles keyed by IRI or IRI suffix: `{ label, purpose?, until?, to?, paths? }`; `to` and
  `paths` let the Lens name the agreement when an event carries only an access rule), `labels`
  (plain names: `/path` in the holder's pod, `<pod>:/path` in one organisation's, `*:/path` in
  any other; a trailing `*` matches a prefix, the longest wins), `revokeCaveat` (template
  with `{org}` and `{holder}`), `recordDrawers` (default `["/inbox/"]`), `calendar`
  (`label(day)`, `dayOf(date)`), `grantsHref`, `ledgerHref`, `loadTurtle`.
- `push(entry, { replayed })`: replayed entries rebuild state silently; live ones animate and
  are announced in the polite live region. Duplicates (same `source` and `id`) are ignored.
  The model takes each entry at once; the drawing (map, announcement, motion, panels) happens
  once per animation frame for everything pushed since the last one, or on a short timer while
  the page is hidden. `flush()` draws what is pending now.
- `setStep(step | null)`, `setSteps(outline)`, `setMode("guided" | "free" | "present")`,
  `setEnd(end | null)` (the card after the last step: `{ title, body, links }`, with facts
  counted from the log; the first link is the main one), `setUnderWay({ href } | null)` (another
  demo is under way), `focusEnd()`, `focusNext()`, `focusStep()`,
  `view("step" | "grants" | "not-shared" | "raw" | "ledger" | "examiner")`, `collapsed`,
  `totals()`, `flush()`; `ledgerOptions` (illustrative comparison, calls to action, restart,
  `compliance`). `view("examiner")` opens the ledger on its examiner tab; with `ledgerHref` it
  goes there with `?view=examiner`, which `<journey-ledger>` reads.
- Events (bubbling, composed): `lens-act`, `lens-next`, `lens-back`, `lens-restart`,
  `lens-popout`, `lens-toggle`, and `lens-inset` (`{ right, bottom }` in px: the space the host
  page should leave free; mount.ts applies it).
- Layout: a 376 px dock at ≥ 1180 px (52 px rail when collapsed), a bottom sheet with a 64 px
  peek below that, `layout="window"` for pop-out. Escape collapses it; it never traps focus.

## What shows, and what is under "Show the detail"

On a phone, the collapsed bar shows the step's text cut to three lines, and under it, never cut, what
to press. In the log, the holder's own reads and the organisations' own files and set-up are each
folded into one line with a count. "Not shared" lists records by name: what each party read, wrote,
signed, was refused and did not open.

By default the Lens shows the step (title, text, buttons), then one line under "What Solid does
here": the step's headline. An expected refusal is added there in a sentence, with the caveat on
what an ended access does not undo, and on a phone's
collapsed sheet it takes the step text's place. The practice note, chips, before/after card, map,
tabbed log and access-log link are behind one disclosure button.

- `detailOpen` reads or sets it. Setting it (as the button does) keeps the visitor's choice in
  `localStorage` (`solid-lens:detail`), for every step, demo and page on the origin.
- Without a choice: closed beside a step and beside the ending; open in free play once the log has
  an entry, and in the popped-out window. Present mode always shows it, and has no button.
- `view("step" | "grants" | "not-shared" | "raw")` opens it for the page, without making that the
  visitor's choice. A test that reads the map, chips or log in a browser opens it first.

## How entries are read (contract interpretations other lanes rely on)

- **Pod saw vs app said.** Pod entries (labelled "Vault saw" for visitors) have a solid border,
  app notes a dashed one; the two are never merged.
- **Visitor wording.** Everything the Lens shows says "data vault" (or "vault": "ALEX'S VAULT",
  "vault read", "not through the vault"); "pod" stays in code, kinds (`ChipKind` "pod read" is
  shown as "vault read"), CSS classes and data attributes.
- **Map layout.** Organisations alternate left and right of the cabinet in the order they were
  met; none sit above it. Each grant is one straight line from the organisation to its own port
  on the cabinet wall facing it, so lines never cross each other or pass behind a node; the
  cabinet grows to the height of the columns. Which drawers a grant reaches is marked on the
  drawers (a bar in the organisation's colour on the facing wall) for the current organisation,
  or the one the pointer is over; the drawer labels and edge titles say the same in words.
  Requests travel from the drawer along the wall to the port and out; paths between
  organisations run in the gutter beside the cabinet and over its top. `.edge[data-org]` is a
  group (title, hit band, line) carrying `data-state`.
- **Paths** may be pod-relative (`/documents/a`) or carry `/pods/<owner>` or an origin; the
  Lens normalises all three. A drawer is the top-level container of a path on the holder's pod
  (`pod: "alex"`), labelled from `resource.drawer`, else from `config.drawers`, else the
  humanised segment.
- **Grants** are folded from `acl.granted` / `acl.revoked` of successful ACL writes on the
  holder's pod. An organisation sharing its own files with another (an ACL write on its own pod)
  makes that agent part of the journey but is not a grant of the holder's. Rule agents
  map to organisations by the `/pods/<owner>/profile/card#me` WebID shape. When an
  organisation's last rule is removed, the grant is **expired** if the removing request has
  `actor.viaAgent: true` (the holder's app applying expiry automatically, design.md §b.4) and
  **withdrawn** otherwise. An end recorded by the holder says which it was, whoever took the rules
  away: a record written at `/consents/<id>-expired` or `<id>-used` makes the agreement
  `/policies/<id>` ended as agreed, and `<id>-withdrawn` makes it withdrawn. Agreements are named
  in `config.grants`. A rule is identified by agent, resource, scope and
  `acl:origin` limits, and an event lists only the modes it removed, so a rule keeps the modes it
  still has: taking one mode away, or an origin-limited rule beside an unlimited one, narrows a
  grant without ending it, and the entry reads "{holder} narrowed {org}'s access to {resource}"
  ("{org} narrowed what {other org} may do with {resource}" between organisations). The test is
  per ACL document and from what the log has shown: a change that leaves one organisation some
  rules and another none reads as stopping sharing (or a withdrawal) for both, and rules the log
  never showed (the seed's) are not counted as left. When a resource below an inherited rule gets
  an ACL document of its own without that rule, the runtime reports a removal scoped to the
  resource; the inherited rule stays in force for the rest of the container but no longer makes
  its agent a reader of that resource (`whoCanRead`).
- **Untagged entries** (app notes carry no `tour`) belong to the current step when they arrive
  live. On replay a note takes the preceding request’s step. A request without a tag and its
  notes count as free play or background activity.
- **Organisation-to-organisation notes** name the other party in `refs`, as an org slug or a
  WebID; without one the arc cannot be drawn and only the text appears.
- **Sharing between organisations** (an ACL write on an organisation's own pod) reads "{org}
  shared {resource} with {other org}" / "stopped sharing", labelled "in its own data vault,
  between organisations" and "not one of {holder}'s grants". It adds no drawer and draws no key on the
  map (`motionOf` gives `self`).
- **Signature results** on the resource card come from `verified` notes whose `refs` include the
  resource's path.
- **Refusals** say why from the grant history at that moment: "no grant covers it", "no rule in
  force covers it", or "grant withdrawn 20 seconds ago" / "access ended" after an ending.
- **Before/after card** (§c.4): a refusal by an organisation whose grant has ended is compared
  with that organisation's latest successful request for the same method and path. It says
  "Allowed" and "Refused"; the status codes are in `data-status` and the Raw tab.

- **Runtime notes.** `notified` and `grant-used` notes come from the demo runtime, not an app
  (pod-runtime README, "Runtime services"). They are dashed like app notes but read "Runtime
  said". A notice says "{org} was told that {resource} changed", labelled "notified by the demo
  runtime; the Solid Notifications Protocol in production". A back-office revoke that follows a
  `grant-used` note for the same organisation is labelled "one-time grant, closed by {holder}'s
  wallet" instead of "expiry applied automatically".
- **Set-up writes.** An empty place the holder makes for someone else's record (a successful write
  by the owner with no types, no credential and no file extension) reads "{holder} set up
  {resource}". It is not an upload, and it evidences no obligation.
- **Preparation.** Requests tagged with the step `preparation` (`PREPARATION_STEP`) bring the pods
  to where a demo starts. They are in the log and its totals, but belong to no step: they light no
  chip and are never the headline. See `@mortgage/tour`'s README for how to tag them.
- **Chips** light when the entry the step waits for arrives (`LensStep.expects`), not for any entry
  of the same kind: the page's own reads as it opens light nothing. Where several chips share a
  kind, or the step names no entry for one, they light when the step is done.
- **Dates** are said as dates ("Wed, Dec 2, 2026"); a calendar that does not count plain days
  keeps its own label.
- **Change history.** A resource card lists every write and delete the pod accepted for that
  resource in this session (writer, created/changed/deleted, back-office or not, time):
  `resourceHistory(model, pod, path)`. It comes from pod entries only, never from what the
  resource says about itself; seeded writes are not in the log and are not listed.

## Examiner view

A tab of the access log ("Journey" | "Examiner view"), available to every demo:

- **Obligations.** `ledgerOptions.compliance` (or `<journey-ledger>`'s options) is a list of
  `{ id, obligation, rule, source?, evidence }`. `evidence` holds entry patterns matched like a
  tour step's `expect` (keys match recursively, a `path` also matches by suffix, an app-note
  `kind` matches notes only). An obligation is "evidenced" only when every pattern has at least
  one matching entry; the matching entries are listed under it. Otherwise it reads "Not
  evidenced in this session".
- **Access register.** One row per request a pod answered for an organisation other than its
  owner: when, who (and whether its back-office agent), read / wrote / deleted / refused, which
  record, allowed or refused, and "under": the agreement's label from `grants`, "the access rules
  of {owner}'s vault" when no one agreement can be named, or "none: refused, {reason}". Exports
  as CSV, with the paths and status codes the page leaves out.
- **Changes to access.** Every successful ACL write, in the Lens's own words.

## Journey ledger totals (the definitions test 13 recomputes)

The page is called "Access log" on screen, and the journey ledger in the code.

Counted over all received entries:

| Total | Definition |
|---|---|
| Organisations involved | distinct organisation nodes (an app's `actsAs`) appearing as a pod event's actor or pod owner, an ACL rule's agent, a note's `org`, or an org-to-org note's other party; never a person or business that is a registered holder |
| Grants active / expired / withdrawn | one per organisation granted access to the holder's pod, by its final state |
| Permissions in force / ended as agreed / withdrawn (`permissions`) | one per agreement in `config.grants` the holder gave, by its final state; an organisation can hold several |
| Credentials issued | successful writes (`kind: "write"`) to the holder's pod with `resource.credential`: a record signed again to replace the last one counts again |
| Reuses of a credential | successful reads of its path by organisations other than the writer and the holder |
| Documents delivered to the data vault | distinct holder-pod paths written successfully by an organisation, without a credential, outside `recordDrawers`, not `.acl` |
| Requests refused | pod entries with `kind: "denied"` or status 401/403 |
| Uploads by the holder | distinct holder-pod paths written successfully by the holder, outside `recordDrawers`, not `.acl`, not a set-up write |

Pass the holder's bookkeeping drawers (policies, consent records, inbox) as `recordDrawers` so
they are not counted as uploads.

## Tests

`pnpm test` (Vitest, the model against `test/fixtures/events.json`, a hand-written log covering
every event and note kind in a fictional trail-expedition story, and against
`test/fixtures/runtime-services.json`, recorded from the real pod host and wasm by pod-runtime's
`test/host/lens-fixture.test.ts`, which fails if the host's output drifts) and `pnpm test:e2e`
(Playwright against `test/harness/`: every map state, refusal text, reduced motion, axe with the
dock open, collapsed and as a 390 px sheet, keyboard, ledger totals and CSV, the examiner view
and change history with axe; `?fixture=services` loads the recorded log).

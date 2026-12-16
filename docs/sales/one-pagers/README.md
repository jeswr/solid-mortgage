# Per-organisation one-pagers

> **DRAFT — internal to EDMA's engagement team.** Pending legal review (sm-5q2);
> not cleared for external circulation.

Sales PLAN item 3 (`docs/sales/PLAN.md`): one page per target organisation for EDMA's
engagement team — the org's ecosystem role, its seat in the demo, the tailored proposition,
what building it for real entails, the CDMC hook, and the ask. Voice and claims baseline:
`../master-narrative.md` + `../benefits-one-sheet.md`; per-org grounding:
`docs/research/org-map.md` + the EDMA role-map sheet (internal, 4 Jun 2026).

## Outreach-priority order (DEP founders first — SPEC §12)

Seats are named by the app that plays the role in the current demo (static rebuild, decision
0017): one site at <https://solid-mortgage.vercel.app/>, each app under `/<slug>/`, every
organisation fictional (`content/orgs.ts`). Each pager's seat section was written for the
earlier five-scene build, in which apps were "modelled on" the real organisations; refresh it
against `docs/rebuild/design.md` §a before the pager is used.

| # | Organisation | One-pager | Seat (app) | EDMA status | Gate / note |
|---|---|---|---|---|---|
| 1 | Freddie Mac | [freddie-mac.md](freddie-mac.md) | AUS (`apps/aus`, Castellan) | Member; **DEP Founder** | Outreach co-lead |
| 2 | Fifth Third Bank | [fifth-third.md](fifth-third.md) | Competing pre-qual lender (`apps/lender-b`, Copperfield) | Member; **DEP Founder** | Outreach co-lead |
| 3 | Bank of America | [bank-of-america.md](bank-of-america.md) | Originating lender (`apps/lender`, `apps/lender-desk`, Juniper) | Member | |
| 4 | Mastercard (Open Banking / Finicity) | [mastercard.md](mastercard.md) | Asset data (`apps/bank`, Alder Bank) | Member per internal sheet — **publicly unconfirmed** | **Gate: re-verify membership before use** (research-gaps C4) |
| 5 | Wolters Kluwer (eOriginal) | [wolters-kluwer.md](wolters-kluwer.md) | eClosing, run by the settlement agent (`apps/title`, Sextant) | Member | eNote-share stat dated Jan 2022 — keep the date attached |
| 6 | Verizon | [verizon.md](verizon.md) | Pod provider (`apps/wallet`, Cairn) | Member (confirmed Mar 2021) | Re-verify current engagement before outreach (decision 0003) |
| 7 | USAA | [usaa.md](usaa.md) | Homeowner's insurance (`apps/insurer`, Wrenfield Mutual) | Member | Insurance is now an interactive step; pager needs its refresh |
| 8 | GLEIF (Americas) | [gleif.md](gleif.md) | Org identity; business register and LEI issuer in the KYB demo (`apps/registry`, Halyard) | Member | Standards contribution, no app build |
| 9 | Truist | [truist.md](truist.md) | Servicer (`apps/servicer`, Marigold) | Member | |
| 10 | Equifax (+ The Work Number) | [equifax.md](equifax.md) | Credit bureau (`apps/bureau`, Quillon) + employment/income (`apps/payroll`, Ledgerly) | **Not a member** — external | One approach covers two seats |
| 11 | Cotality | [cotality.md](cotality.md) | Appraisal (`apps/appraisal`, Plumbline) | **Not a member** — external | Alternate if stalled: Clear Capital (org-map role 6) |
| 12 | First American | [first-american.md](first-american.md) | Title (`apps/title`, Sextant) | **Not a member** — external | |

## MISMO engagement note

MISMO (the MBA's standards subsidiary) is engaged through its **open workgroups**, not a
one-pager: pod credential payloads map to MISMO v3.4 fields via the CoP's FIBO↔MISMO binding
table, and the partner phase joins the eMortgage/RON workgroups, which are open to non-members
(org-map role 9; SPEC §12).

## Rules that apply to every pager

- **Concept-demo status** stated once per pager. The demo's organisations are fictional; a
  pager may say which fictional organisation plays the reader's role, never that the demo is
  "by" or "modelled on" the reader. No logos or trade dress; nothing that reads as an offer or
  solicitation of credit (decisions 0002 + R1–R8 addendum, 0017).
- **No GSE product marks** — GSE programmes are described, never named by product identifier
  (R3).
- **Every claim traceable**: bracketed numbers = `docs/research/mortgage-process.md` source
  list; org-map = `docs/research/org-map.md`; role-map sheet = the internal EDMA member/role
  directory (4 Jun 2026).
- **Caveats that travel** (research-gaps §3): Mastercard membership publicly unconfirmed; the
  eOriginal ~92% eNote share is dated January 2022; Microsoft, if mentioned, is a CDMC
  *workgroup participant*, never "member".
- **Screenshots** in `img/` are captured from the built site, Lens included, by walking the
  guided path from fresh demo data (`../scripts/capture-screenshots.spec.ts`; how to re-run:
  `../README.md`). Re-capture after any visible change to the apps rather than editing images.

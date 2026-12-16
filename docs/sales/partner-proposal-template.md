<!-- AUTHORED-BY Claude Opus 5.5 -->

# Partner-phase product proposal — template

> **DRAFT — internal to EDMA's engagement team.** Pending legal review (sm-5q2);
> not cleared for external circulation.

Sales PLAN item 7 (`docs/sales/PLAN.md`). Use it when an organisation from the outreach plan
reaches step 4 of the follow-up cadence (`outreach-plan.md` §5) and wants to build its seat for
real. Copy this file to a working document per organisation, fill every `[…]`, and delete the
guidance in *italics*. Ground every statement in the organisation's one-pager
(`one-pagers/<org>.md`), the master narrative and `docs/research/`; the proposal makes no claim
the one-pager does not.

The rules of the whole pack apply: concept-demo status stated once, nothing that reads as an
offer or solicitation of credit, no claim of endorsement, and the demo's organisations stay
fictional — the proposal is about the partner's own production system, not a rebranding of the
demo app (decision 0017).

---

## 1. Cover

| Field | Value |
|---|---|
| Partner | [organisation] |
| Role in the mortgage value chain | [from one-pager "Your role" and `docs/research/org-map.md` role number] |
| Seat in the demo | [app path and fictional organisation, from `one-pagers/README.md`] |
| EDMA status and route | [member / DEP founder / external; route from `outreach-plan.md` §2] |
| Gates still open | [e.g. Mastercard membership re-verification (research-gaps C4); Verizon engagement (decision 0003); none] |
| Proposal owner (EDMA) | [name] |
| Date / version | [date] / v0.1 |

## 2. What the demo shows today

*Two or three sentences: the guided-path steps where the partner's role acts
(`master-narrative.md` §4 lists them by chapter; `content/mortgage/tour.ts` has the exact
copy), and one screenshot from `one-pagers/img/`. Say plainly what is simulated: sign-in, the
organisations, the data, the dates (master narrative §6).*

[…]

## 3. Production scope

*Start from the one-pager's "What building it for real entails" list; each bullet becomes one
work package. Keep the honest scoping the one-pager carries (retention duties, authority-based
servicing transfer, ZK audit gate). Mark each package In, Out or Later.*

| # | Work package | In / Out / Later | Depends on | Notes |
|---|---|---|---|---|
| WP1 | [e.g. credential issuance endpoint on the existing verification product] | In | §5 stage [n] | […] |
| WP2 | [e.g. freshness and status semantics (decision 0007)] | In | WP1 | […] |
| WP3 | [e.g. field mapping into the FIBO↔MISMO v3.4 binding table (`fibo-mismo-binding.md`)] | In | CoP workgroup | Shared CoP deliverable, not the partner's alone |
| WP4 | […] | Later | […] | […] |

**Out of scope, stated:** [e.g. replacing the partner's system of record; borrower-consent
requirements the law does not impose; production use of the threshold proofs before external
audit.]

## 4. Effort bands

*Give each work package a band. The bands are relative sizes for comparing packages across
partners; the partner's own engineers supply the estimates behind them. Do not quote a figure
that the partner has not estimated.*

| Band | What it means | Typical shape |
|---|---|---|
| **S** | Configuration, mapping or a standards contribution; no new service | Vocabulary or binding-table work; identifier resolution |
| **M** | One new integration in one existing system | A credential-issuance endpoint beside an existing product; a pod-grant intake path |
| **L** | A new service, or changes across several systems | Status and re-issue infrastructure; settlement-flow integration |
| **XL** | A new operated platform with its own obligations | Managed pod hosting with custody SLAs and audit duties |

| Work package | Band | Partner estimate | Confidence |
|---|---|---|---|
| WP1 | [S/M/L/XL] | [person-weeks, from the partner] | [low/medium/high] |
| … | | | |

## 5. Migration path: from in-browser pods to a hosted pod provider

The demo has no server: every pod runs in the visitor's browser (sparq's WebAssembly Solid
server in a service worker), sign-in is simulated, and access control is real (decision 0017;
`docs/rebuild/design.md` §d). A production deployment moves the same apps, one stage at a time,
onto pods a provider hosts. Name the stage the pilot targets.

| Stage | What changes | What stays | Source |
|---|---|---|---|
| **0. Today** | — | Path-per-organisation on one site (`/<slug>/`); WAC enforced by the pod server against the caller WebID the runtime passes | decision 0017; `technical-faq.md` "Pods and identity" |
| **1. Host per organisation** | Each organisation on its own hostname once a custom domain is attached; the caller is then the browser-verified origin | The same build; cross-app links already go through `appUrl()`, so path or host mode is one switch | design.md §0 "Origins", §d.4; build-plan lane H1 (needs a domain) |
| **2. Hosted pods** | Pods move from the browser to a hosted Solid server; data persists across devices | The apps: they use ordinary Solid HTTP through `podFetch`, so they point at a hosted pod without changing their reads and writes | design.md §d.3 |
| **3. Real identity** | Simulated sign-in is replaced by Solid-OIDC: each organisation and the borrower authenticate with their own WebID; the access rules are enforced against authenticated callers | Grants, credentials and the access rules the demo already writes | design.md §d.3 ("a later option, not part of this build") |
| **4. Provider choice** | The borrower picks a pod provider; the provider runs hosting under the CoP's conformance criteria (the pod-provider seat, `one-pagers/verizon.md`) | The partner's integration: it speaks Solid to whichever provider the borrower uses | `one-pagers/verizon.md` "What building it for real entails" |

**Upstream dependencies.** The pod server is `@sparq-org/solid-server`; the gaps the rebuild
found are listed in `docs/rebuild/wasm-findings.md` §11 and go upstream to `sparq-org/sparq`
(AGENTS.md rule 4). The hosted-server and identity-provider choice for stages 2–3 is open: the
earlier plan (sparq native server plus Keycloak, decision 0011) was superseded by decision 0017
and needs a fresh decision before a pilot depends on it. Host-blind custody (client-side
encryption) is a design requirement to evaluate at stage 2, since access control alone leaves
the host able to read stored data (`one-pagers/verizon.md`).

*For the partner: [which stage the pilot targets, what the partner runs, what the CoP or a pod
provider runs.]*

## 6. Conformance and certification hooks

*Pick the hooks that apply; cite each.*

- **CDMC.** "Consumer-permissioned data, held to CDMC-grade governance" (master narrative §3):
  [which CDMC capabilities the work packages evidence, and who assesses them].
- **Standards artifacts.** The FIBO↔MISMO v3.4 binding table (`fibo-mismo-binding.md`; its
  MISMO column is still pending workgroup verification) and MISMO's open workgroups
  (`one-pagers/README.md`, MISMO note).
- **Credentials.** W3C Verifiable Credentials 2.0 with Data Integrity signatures, SHACL shapes
  for every written resource, status lists for revocation (`technical-faq.md` "Credentials";
  decision 0007).
- **Zero-knowledge proofs.** Research-grade today; external cryptographer sign-off is the gate
  before any production use (master narrative §6; decision 0005).
- **Partner-specific.** [e.g. GSE acceptance path for pod-mediated reports; vLEI role
  credentials; RON certification.]

## 7. Pilot structure

| Phase | Goal | Exit criterion | Duration |
|---|---|---|---|
| Discovery | Confirm scope, data, legal and retention constraints | Signed-off scope (§3) and stage (§5) | [partner estimate] |
| Build | Work packages marked In | Each package demonstrable against the demo's flow | [partner estimate] |
| Pilot | [synthetic data / limited real users, as the partner's compliance allows] | [measurable outcome: e.g. verification turnaround, copies avoided, grants enumerable] | [partner estimate] |
| Review | CDMC-framed assessment and the CoP write-up | Go / no-go for production | [partner estimate] |

**Measures.** Use only measures the partner can observe in its own systems, and compare them
with the cited baselines in `benefits-one-sheet.md`, never with the demo's illustrative
figures (R5).

## 8. Risks and honest limits

*Carry the one-pager's honest-scoping lines over verbatim, and add the partner's own.*

- Granted access reduces unmanaged copies; regulated parties still keep what retention rules
  require, and revoking a grant does not claw back a retained copy (master narrative §6).
- [Partner-specific: e.g. servicing transfers need no borrower consent [30]; the production
  design is authority-based access with borrower notification.]
- [Open gates from §1.]

## 9. The ask and next step

[One sentence: what the partner commits to (people, data, a pilot surface) and what the CoP
provides (reference implementation, binding table, conformance frame); the date of the next
working session.]

---

*Sources: `docs/sales/PLAN.md` item 7; `one-pagers/*.md` "What building it for real entails";
`docs/rebuild/design.md` §0, §d.3, §d.4; `docs/rebuild/build-plan.md` lane H1;
`docs/rebuild/wasm-findings.md` §11; decisions 0005, 0007, 0011 (superseded), 0017.*

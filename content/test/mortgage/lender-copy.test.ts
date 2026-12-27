// AUTHORED-BY GPT-6.3 Astra
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "vitest";
import { COPIES_TODAY, MORTGAGE_COMPLIANCE, SEATS, SOURCE_LINKS } from "../../mortgage/outcomes.js";
import { TOUR } from "../../mortgage/tour.js";

const read = (path: string) => readFileSync(resolve(import.meta.dirname, "../../..", path), "utf8");

test("the live script agrees with the signers, the three stops to read and the time on screen", () => {
  const pitch = read("docs/sales/master-narrative.md").replace(/\s+/g, " ");
  expect(pitch).toMatch(
    /Alex signs the note and (?:the )?mortgage.*seller signs the (?:warranty )?deed/i,
  );
  expect(pitch).toMatch(/16 minutes/);
  expect(pitch).not.toMatch(/Nothing is mocked|Every step is a real action/);
  const readOnly = TOUR.flatMap((step, i) => (step.action ? [] : [i + 1]));
  expect(readOnly).toEqual([6, 10, 24]);
  expect(pitch).toMatch(/steps 6, 10 and 24/i);
});

test("the public register and the private recording receipt are separate", () => {
  const recording = TOUR.find(({ id }) => id === "county-record");
  expect(recording?.lens.headline).toMatch(/public.*receipt/i);
  expect(recording?.lens).not.toMatchObject({ headline: expect.stringMatching(/no Solid here/i) });
  expect(recording?.lens.chips.map((chip) => chip.kind)).toEqual(["pod write"]);
  expect(recording?.lens.notShared?.join(" ")).toMatch(/county.*nothing.*Alex/i);
  const docs = ["docs/rebuild/design.md", "docs/sales/master-narrative.md"].map(read).join("\n");
  expect(docs).not.toMatch(/no Solid here|Solid is not involved in the register/i);
});

test("the live pitch describes what stays on file and the limits of electronic delivery", () => {
  const pitch = read("docs/sales/master-narrative.md").replace(/\s+/g, " ");
  expect(pitch).toMatch(/participating bank|Alder .*voluntary/);
  expect(pitch).not.toMatch(
    /nothing for them to retain|written once|date it reached the vault is the date that counts|Today that means a phone call/,
  );
  expect(pitch).toMatch(/electronic delivery/);
});

test("the live pitch gives Castellan exactly the two records it checked", () => {
  const pitch = read("docs/sales/master-narrative.md").replace(/\s+/g, " ");
  expect(pitch).not.toContain("it read three credentials");
  expect(pitch).toMatch(/Castellan checks .*income and assets/);
});

test("servicing protection is for on-time receipt, not an extension", () => {
  const transfer = TOUR.find(({ id }) => id === "servicer-connect");
  expect(transfer?.realWorld.rule).toMatch(/receive/i);
  for (const name of ["master-narrative.md", "benefits-one-sheet.md", "one-pagers/truist.md"]) {
    expect(read(`docs/sales/${name}`)).not.toMatch(/60-day (?:payment )?grace/i);
  }
});

test("the six application items start the estimate clock without mandatory supporting documents", () => {
  const submission = TOUR.find(({ id }) => id === "apply-submit");
  expect(submission?.realWorld.rule).toMatch(/Loan Estimate/i);
  expect(submission?.realWorld.rule).toMatch(/cannot require .*document/i);
  const intent = TOUR.find(({ id }) => id === "intent-to-proceed");
  expect(intent?.realWorld.rule).toMatch(/recei.*estimate.*intent/i);
  expect(intent?.realWorld.rule).toMatch(/reasonable .*credit report/i);
});

test("the bureau checks authorization in Alex's vault and supplies the full report itself", () => {
  const credit = TOUR.find(({ id }) => id === "desk-credit-aus");
  expect(credit?.body).toMatch(/Quillon.*authori[sz]ation/i);
  expect(credit?.lens.headline).toMatch(/Alex[’']s data vault.*notice/i);
  expect(credit?.lens.notShared?.join(" ")).toMatch(/Alex[’']s data vault/);
  expect(credit?.lens.chips).toContainEqual({ kind: "pod read", label: "Credit authorization" });
});

test("the full credit report is Juniper’s underwriting choice, with reissue available", () => {
  const summary = TOUR.find(({ id }) => id === "bureau-share");
  expect(summary?.body).toMatch(/Juniper .*report/i);
  expect(summary?.body).not.toMatch(/a lender must .*order/i);
  expect(summary?.realWorld.rule).toMatch(/valid.*report.*reissu/i);
  expect(SOURCE_LINKS[summary?.realWorld.source ?? ""]?.href).toContain(
    "/associating_a_credit_report.htm",
  );
  expect(SEATS.find(({ seat }) => seat === "Lender")?.stays).toMatch(/obtain.*acceptable.*report/i);
  const design = read("docs/rebuild/design.md").replace(/\s+/g, " ");
  expect(design).not.toMatch(/lenders must (?:still )?pull their own/i);
});

test("the sale references the eNote and scopes the notice to this transfer", () => {
  const sale = TOUR.find(({ id }) => id === "deliver-loan");
  expect(sale?.body).toMatch(/reference|registry number/i);
  expect(sale?.body).toMatch(/control.*(separate|simulated)|does not transfer control/i);
  expect(sale?.realWorld.rule).toMatch(/Castellan.*30 calendar days/i);
});

test("getting a signed bank summary depends on a participating bank and the customer", () => {
  const bank = TOUR.find(({ id }) => id === "bank-share");
  expect(bank?.body).toMatch(/voluntarily|chooses to|offers this service/i);
  expect(bank?.body).toMatch(/Alex (asks|approves|allows|agrees)/);
  expect(bank?.realWorld.rule).toMatch(/voluntary|participating|no .*duty/i);
  expect(read("apps/welcome/src/story-mortgage.ts")).toMatch(
    /participating bank|bank .*voluntarily/i,
  );
});

test("the refused read is a dated summary and the register only describes this run", () => {
  const read = TOUR.find(({ id }) => id === "denied-read");
  const log = TOUR.find(({ id }) => id === "ledger");
  expect(read?.body).toMatch(/dated|snapshot/i);
  expect(read?.body).not.toContain("accounts today");
  expect(log?.realWorld.rule).not.toContain("every company");
  expect(log?.realWorld.rule).toMatch(/evidence|review|check/i);
});

test("an updated mortgagee clause is another issue of evidence on the same policy", () => {
  const binding = TOUR.find(({ id }) => id === "insurance-bind");
  expect(binding?.body).toContain("closing");
  expect(binding?.body).not.toMatch(/once/);
  expect(binding?.lens.headline).not.toMatch(/once/);
  expect(read("apps/insurer/src/screens/Quote.tsx")).not.toMatch(/vault once/);
});

test("the glossary dates the injunction and separates the 2024 text from today's practice", () => {
  const glossary = read("docs/glossary.md");
  expect(glossary).toContain("October 29, 2025");
  expect(glossary).toContain("December 22, 2026");
  expect(glossary).toMatch(/barred .*enforcing|enjoined .*enforcing/i);
  expect(glossary).toMatch(/Alder Bank .*directly/);
  expect(glossary).not.toMatch(/In the demo, this is the asset verification provider/);
});

test("no present bank sharing obligation in the mortgage story, narration or walkthrough", () => {
  const text = [
    ...TOUR.map((step) => JSON.stringify(step)),
    ...SEATS.map((seat) => JSON.stringify(seat)),
    ...[
      "content/mortgage/README.md",
      "apps/welcome/src/story-mortgage.ts",
      "apps/welcome/src/mortgage/LenderQuestions.tsx",
      "apps/bank/src/screens/Share.tsx",
      "video/mortgage/narration.md",
      "video/published/mortgage/captions.vtt",
      "docs/research/mortgage-process.md",
      "docs/rebuild/design.md",
      "docs/glossary.md",
    ].map(read),
  ]
    .join("\n")
    .replace(/\s+/g, " ");
  expect(text).not.toMatch(
    /\b(?:banks?|financial institutions?|data providers?) (?:today |now )?(?:must|ha(?:s|ve) to|(?:is|are) (?:required|obliged) to) (?:share|provide access|release|make available|send .*?data)/i,
  );
  expect(text).not.toMatch(
    /(?:1033|open banking rule) (?:now )?(?:requires|compels|forces|mandates)\b/i,
  );
});

test.each([
  ["C1", "1026.2"],
  ["C2", "1026.19"],
  ["C13", "1002.14"],
  ["C18", "1026.23"],
  ["C19", "1026.39"],
  ["C20", "1024.33"],
] as const)("%s links to the text of §%s instead of the general index", (key, section) => {
  expect(SOURCE_LINKS[key]?.href).toBe(`https://www.law.cornell.edu/cfr/text/12/${section}`);
});

test("a delivery and a receipt or intent are different events", () => {
  const evidence = (id: string) => MORTGAGE_COMPLIANCE.find((item) => item.id === id)?.evidence;
  expect(evidence("loan-estimate")).toEqual([expect.objectContaining({ status: 201 })]);
  expect(evidence("closing-disclosure")).toEqual([expect.objectContaining({ status: 204 })]);
  expect(
    MORTGAGE_COMPLIANCE.find((item) => item.id === "closing-disclosure")?.obligation,
  ).toContain("at least");
});

test("the comparison leaves underwriting with the lender and avoids assuming the servicer gets income", () => {
  expect(SEATS.find((seat) => seat.seat === "Lender")?.stays).toMatch(/accuracy|review|evaluate/);
  expect(SEATS.map((seat) => seat.changes).join(" ")).not.toMatch(
    /No verification calls|instead of the document/,
  );
  expect(COPIES_TODAY.slice(0, 2).flatMap((row) => row.holders)).not.toContain("Servicer");
});

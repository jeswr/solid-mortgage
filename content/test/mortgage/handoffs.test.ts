// AUTHORED-BY GPT-6.3 Astra
import { expect, test } from "vitest";
import { TOUR } from "../../mortgage/tour.js";

// A timeout while waiting for optional log entries must never make Next interrupt filing.
test.each([
  ["desk-credit-aus", "lender", "/loans/JHL-1001/records/underwriting-findings", 201],
  ["title-commitment", "lender", "/loans/JHL-1001/orders/title", 204],
  ["insurance-bind", "lender", "/loans/JHL-1001/pointers/evidence-of-insurance", 201],
  ["deliver-loan", "insurer", "/issued/evidence-of-insurance", 204],
] as const)("%s waits for the lender handoff", (id, pod, path, status) => {
  const step = TOUR.find((candidate) => candidate.id === id);
  expect(step?.done.event).toMatchObject({ kind: "write", method: "PUT", path, pod, status });
  expect(step?.expect).toContainEqual(step?.done.event);
});

test.each([
  ["payroll-share", "payroll", "/issued/employment-income-anchor"],
  ["bank-share", "bank", "/issued/assets"],
  ["bureau-share", "bureau", "/issued/credit-summary-anchor"],
  ["apply-consent", "alex", "/consents/g4-credit-report-authorisation"],
  ["appraisal-report", "alex", "/consents/g5-expired"],
  ["closing-sign", "alex", "/consents/g1-expired"],
  ["servicer-connect", "alex", "/mortgage/servicing/escrow-statement"],
] as const)("%s keeps the page open for the last record", (id, pod, path) => {
  const step = TOUR.find((candidate) => candidate.id === id);
  expect(step?.done.event).toMatchObject({ kind: "write", method: "PUT", path, pod, status: 201 });
  expect(step?.expect).toContainEqual(step?.done.event);
});

test("order completion includes the settlement permission and recording includes the notice to Juniper", () => {
  expect(TOUR.find((step) => step.id === "order-services")?.done.event).toMatchObject({
    kind: "grant",
    path: "/mortgage/closing/.acl",
    pod: "alex",
  });
  expect(TOUR.find((step) => step.id === "county-record")?.done.event).toMatchObject({
    kind: "write",
    path: "/inbox/",
    method: "POST",
    pod: "lender",
    actor: { org: "title" },
  });
});

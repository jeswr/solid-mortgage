// AUTHORED-BY Claude Opus 5.6
/** Each step of this demo cut off by a page reload, then done again (`../cut-off.ts`). */
import { STEPS } from "../../small-dollar-lending/steps.js";
import { describeCutOff } from "../cut-off.js";
import { createHarness } from "./harness.js";

describeCutOff({
  also: {
    prepare: ["PUT fintech-lender/status/.acl", "PUT idv/status/.acl", "PUT maya/inbox/.acl"],
    identity: [
      "PUT maya/policies/s1",
      "PUT maya/consents/s1-given",
      "PUT maya/credentials/.acl",
      "PUT maya/credentials/identity.acl",
      "PUT idv/issued/maya-identity",
    ],
    income: [
      "PUT maya/policies/s2",
      "PUT maya/consents/s2-given",
      "PUT maya/credentials/.acl",
      "PUT maya/credentials/employment-income.acl",
      "PUT maya/credentials/employment-income-anchor.acl",
      "PUT payroll/issued/maya-employment-income",
      "PUT maya/credentials/employment-income-anchor",
      "PUT payroll/issued/maya-employment-income-anchor",
    ],
    "cash-flow": [
      "PUT maya/policies/s3",
      "PUT maya/consents/s3-given",
      "PUT maya/credentials/.acl",
      "PUT maya/credentials/cash-flow.acl",
      "PUT maya/credentials/cash-flow-score-anchor.acl",
      "PUT maya/credentials/returned-payments-anchor.acl",
      "PUT bank/issued/maya-cash-flow",
      "PUT maya/credentials/cash-flow-score-anchor",
      "PUT bank/issued/maya-cash-flow-score-anchor",
      "PUT maya/credentials/returned-payments-anchor",
      "PUT bank/issued/maya-returned-payments-anchor",
    ],
    "credit-summary": [
      "PUT maya/policies/s4",
      "PUT maya/consents/s4-given",
      "PUT maya/credentials/.acl",
      "PUT maya/credentials/credit-summary.acl",
      "PUT bureau/issued/maya-credit-summary",
    ],
    prove: [
      "POST maya/inbox/",
      "PUT maya/policies/a1",
      "PUT maya/consents/a1-given",
      "PUT maya/consents/a1-credit-report-authorisation",
      "PUT maya/consents/a1-credit-report-authorisation.acl",
      "PUT maya/loans/alder/.acl",
    ],
    apply: [
      "PUT maya/policies/l1",
      "PUT maya/consents/l1-given",
      "PUT maya/consents/l1-credit-report-authorisation",
      "PUT maya/consents/l1-credit-report-authorisation.acl",
      "PUT maya/credentials/cash-flow.acl",
      "PUT maya/credentials/employment-income.acl",
      "PUT maya/credentials/identity.acl",
    ],
    decision: [
      "PUT bureau/reports/maya-fintech-lender",
      "PUT bureau/reports/maya-fintech-lender.acl",
      "POST fintech-lender/inbox/",
      "PUT maya/policies/l3",
      "PUT maya/consents/l3-given",
      "PUT maya/credentials/.acl",
      "PUT maya/credentials/repayment-history.acl",
      "PUT maya/loans/finchly/.acl",
    ],
    "decline-notice": [
      "PUT bureau/reports/maya-bank",
      "PUT bureau/reports/maya-bank.acl",
      "POST bank/inbox/",
    ],
    payout: [
      "PUT maya/policies/l2",
      "PUT maya/consents/l2-given",
      "POST .runtime/one-time-grants",
      "PUT maya/banking/payout-instruction.acl",
      "PUT payout/payouts/fl-2048.acl",
      "POST fintech-lender/inbox/",
    ],
    repayments: [
      "PUT bureau/reports/maya-after-fl-2048",
      "PUT bureau/reports/maya-after-fl-2048.acl",
      "PUT maya/credentials/repayment-history",
      "PUT fintech-lender/issued/maya-repayment-history",
      "PUT fintech-lender/loans/fl-2048-closed",
    ],
  },
  // Lenders answer inline. Accelerating Date.now while the runner is idle also
  // spends the proof backend's five-second socket deadline in about 100 ms.
  clock: "real",
  create: createHarness,
  // Spent and lost with the page: the lender's one-time question, and Swiftline's one read. Each is
  // asked for again.
  leaves: {
    prove: {
      "PUT fintech-lender/quotes/maya": ["extra: fintech-lender/inbox/prequalification-* 200"],
      "PUT bank/quotes/maya": ["extra: bank/inbox/prequalification-* 200"],
    },
    payout: {
      "PUT payout/payouts/fl-2048": [
        "different: maya/consents/l2-given 200",
        "different: maya/consents/l2-used 200",
        "different: maya/inbox/ 200",
        "extra: maya/inbox/request-l2-* 200",
      ],
    },
  },
  table: STEPS,
});

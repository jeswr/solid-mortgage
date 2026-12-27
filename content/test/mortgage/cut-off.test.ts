// AUTHORED-BY Claude Opus 5.6
/** Each step of this demo cut off by a page reload, then done again (`../cut-off.ts`). */
import { STEPS } from "../../mortgage/steps.js";
import { describeCutOff } from "../cut-off.js";
import { createHarness } from "./harness.js";

describeCutOff({
  also: {
    "payroll-share": [
      "PUT payroll/issued/employment-income",
      "PUT alex/credentials/employment-income-anchor",
      "PUT payroll/issued/employment-income-anchor",
    ],
    "bank-share": ["PUT bank/issued/assets"],
    "bureau-share": [
      "PUT bureau/issued/credit-summary",
      "PUT alex/credentials/credit-summary-anchor",
      "PUT bureau/issued/credit-summary-anchor",
    ],
    "desk-credit-aus": [
      "PUT bureau/orders/JHL-1001/report",
      "PUT aus/casefiles/JHL-1001/findings",
      "POST lender/inbox/",
    ],
    "order-services": ["POST alex/inbox/", "PUT alex/property/purchase-agreement.acl"],
    "appraisal-report": [
      "PUT lender/loans/JHL-1001/records/appraisal",
      "PUT lender/loans/JHL-1001/orders/appraisal",
      "PUT alex/consents/g5-expired",
    ],
    "refresh-clear": ["POST lender/inbox/"],
    "closing-sign": ["PUT alex/consents/g1-expired"],
    "county-record": ["PUT county/records/2026-0048113"],
    "deliver-loan": ["PUT aus/deliveries/JHL-1001", "PUT alex/consents/g6-expired"],
  },
  create: createHarness,
  table: STEPS,
});

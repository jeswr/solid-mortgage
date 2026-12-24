// AUTHORED-BY Claude Opus 5.6
/** Each step of this demo cut off by a page reload, then done again (`../cut-off.ts`). */
import { STEPS } from "../../small-business-loan/steps.js";
import { createHarness } from "../business-kyb/harness.js";
import { describeCutOff } from "../cut-off.js";

describeCutOff({
  also: {
    prepare: ["PUT northwind/inbox/.acl", "PUT registry/status/.acl", "PUT state/status/.acl"],
    "publish-cash-flow": ["PUT northwind/finance/cash-flow.acl"],
    "tax-compliance": ["PUT state/issued/tax-compliance-northwind-v1"],
    apply: [
      "PUT northwind/credentials/beneficial-ownership.acl",
      "PUT northwind/credentials/org-identity.acl",
      "PUT northwind/credentials/tax-compliance.acl",
      "PUT northwind/finance/cash-flow.acl",
      "PUT northwind/loans/brackenridge/decision.acl",
      "PUT northwind/loans/brackenridge/notice-of-action.acl",
      "PUT northwind/loans/brackenridge/terms.acl",
    ],
    monitoring: ["PUT northwind/finance/cash-flow.acl"],
  },
  create: createHarness,
  table: STEPS,
});

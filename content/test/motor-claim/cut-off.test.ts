// AUTHORED-BY Claude Opus 5.6
/** Each step of this demo cut off by a page reload, then done again (`../cut-off.ts`). */
import { STEPS } from "../../motor-claim/steps.js";
import { describeCutOff } from "../cut-off.js";
import { createHarness } from "./harness.js";

describeCutOff({
  also: {
    prepare: ["PUT insurer/issued/motor-policy"],
    report: [
      "PUT alex/claims/CLM-1/.acl",
      "PUT alex/claims/CLM-1/damage-report.acl",
      "PUT alex/claims/CLM-1/settlement.acl",
      "PUT alex/identity/driver-licence.acl",
      "PUT alex/insurance/motor-policy.acl",
    ],
    "claims-desk": ["PUT repairer/handled/repairreferral-*", "POST alex/inbox/"],
    "repairer-consent": [
      "PUT alex/claims/CLM-1/.acl",
      "PUT alex/claims/CLM-1/damage-report.acl",
      "PUT alex/claims/CLM-1/estimate.acl",
      "PUT alex/claims/CLM-1/invoice.acl",
      "PUT alex/claims/CLM-1/photos/.acl",
      "PUT repairer/handled/claim-grant-c2-*",
      "PUT repairer/jobs/CLM-1",
    ],
    "approve-estimate": [
      "PUT repairer/handled/repairauthorisation-*",
      "PUT repairer/jobs/CLM-1",
      "PUT insurer/claims/CLM-1",
    ],
    complete: ["POST insurer/inbox/"],
  },
  create: createHarness,
  table: STEPS,
});

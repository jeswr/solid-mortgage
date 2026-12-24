// AUTHORED-BY Claude Opus 5.6
/** Each step of this demo cut off by a page reload, then done again (`../cut-off.ts`). */
import { STEPS } from "../../medication-handover/steps.js";
import { describeCutOff } from "../cut-off.js";
import { createHarness } from "./harness.js";

describeCutOff({
  also: {
    prepare: [
      "PUT rosa/inbox/.acl",
      "PUT rosa/consents/m1-given",
      "PUT rosa/allergies/.acl",
      "PUT rosa/discharge/.acl",
      "PUT rosa/medications/.acl",
    ],
    grants: [
      "PUT rosa/policies/m3",
      "PUT rosa/consents/m3-given",
      "PUT rosa/policies/m4",
      "PUT rosa/consents/m4-given",
      "POST pharmacy/inbox/",
      "POST clinic/inbox/",
      "POST alex/inbox/",
    ],
    revoke: ["POST pharmacy/inbox/"],
  },
  create: createHarness,
  table: STEPS,
});

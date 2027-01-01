// AUTHORED-BY Claude Opus 5.6
/** Each step of this demo cut off by a page reload, then done again (`../cut-off.ts`). */
import { SHARED_CREDENTIALS, withdrawKybGrant } from "../../business-kyb/grants.js";
import { STEPS } from "../../business-kyb/steps.js";
import { describeCutOff } from "../cut-off.js";
import { createHarness } from "./harness.js";

const before = SHARED_CREDENTIALS.map((path) => `PUT northwind/${path}.acl`);

describeCutOff({
  renewal: {
    "onboarding-consent": { before, withdraw: (world) => withdrawKybGrant(world, "K1") },
    "disclosed-grant": { before, withdraw: (world) => withdrawKybGrant(world, "K2") },
  },
  also: {
    prepare: ["PUT northwind/inbox/.acl", "PUT registry/status/.acl"],
    "due-diligence": ["PUT bank/kyb/rating/northwind"],
    "disclosed-grant": ["PUT business-lender/kyb/deals/northwind-ownership"],
    "both-banks": [
      "PUT business-lender/kyb/deals/northwind-ownership-held",
      "PUT business-lender/kyb/deals/northwind-ownership",
    ],
    revoke: ["PUT business-lender/kyb/deals/northwind-access-ended"],
  },
  create: createHarness,
  table: STEPS,
});

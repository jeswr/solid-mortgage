// AUTHORED-BY Claude Opus 5.6
/** Each step of this demo cut off by a page reload, then done again (`../cut-off.ts`). */
import { STEPS } from "../../reusable-kyc/steps.js";
import { describeCutOff } from "../cut-off.js";
import { createHarness } from "./harness.js";

describeCutOff({
  also: {
    "card-consent": [
      "POST .runtime/one-time-grants",
      "PUT alex/policies/y1",
      "PUT alex/consents/y1-given",
      "PUT alex/credentials/kyc-attestation.acl",
    ],
    "card-verify": [
      "PUT card-issuer/applications/alex-identity-check",
      "POST .runtime/subscriptions",
    ],
  },
  create: createHarness,
  // Pennant's one read was made, and lost with the page: it asks Alex for another.
  leaves: {
    "card-verify": {
      "PUT card-issuer/applications/alex-signed-statement": [
        "different: alex/consents/y1-given 200",
        "extra: alex/consents/y1-used 200",
        "extra: alex/inbox/request-y1-* 200",
      ],
    },
  },
  table: STEPS,
});

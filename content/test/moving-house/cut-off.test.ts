// AUTHORED-BY Claude Opus 5.6
/** Each step of this demo cut off by a page reload, then done again (`../cut-off.ts`). */
import { STEPS } from "../../moving-house/steps.js";
import { describeCutOff } from "../cut-off.js";
import { createHarness } from "./harness.js";

describeCutOff({
  also: {
    prepare: ["PUT alex/profile/address.dprod"],
    who: [
      "POST payroll/inbox/",
      "POST .runtime/subscriptions",
      "PUT bank/customers/alex-address",
      "PUT payroll/employees/alex-address",
      "PUT alex/profile/address.dprod",
      "PUT servicer/accounts/alex-address",
    ],
    "driver-services": ["PUT state/licensing/alex-address", "PUT state/status/list"],
    treasurer: ["PUT county/treasurer/alex-address"],
    insurer: ["PUT insurer/policyholders/alex-address"],
    "revoke-bank": ["PUT alex/profile/address.dprod"],
    correction: [
      "PUT county/treasurer/alex-address-v2",
      "PUT insurer/policyholders/alex-address-v2",
      "PUT payroll/employees/alex-address-v2",
      "PUT servicer/accounts/alex-address-v2",
      "PUT state/licensing/alex-address",
      "PUT county/treasurer/alex-address",
      "PUT insurer/policyholders/alex-address",
      "PUT payroll/employees/alex-address",
      "PUT servicer/accounts/alex-address",
      "PUT alex/identity/driver-licence",
      "PUT state/issued/driver-licence-v3",
      "PUT state/status/list",
    ],
  },
  create: createHarness,
  table: STEPS,
});

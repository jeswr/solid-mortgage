// AUTHORED-BY Claude Opus 5.5
/**
 * Pennant Card's back office. Pennant reads Alex's statement from its application page, under the
 * one-time grant. After that it follows the bank's own list of withdrawn statements: when the list
 * changes, it checks the statement in its file again (`@mortgage/content/reusable-kyc/agents`).
 */
import "@mortgage/vc-kit/browser/buffer";
import { reusableKycChanged } from "@mortgage/content/reusable-kyc/agents";
import { defineAgent } from "@mortgage/pod-runtime/agents";

export const handlers = defineAgent({
  async changed(message, ctx) {
    await reusableKycChanged(message, ctx);
  },
});

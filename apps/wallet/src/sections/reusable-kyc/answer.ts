// AUTHORED-BY GPT-6.3 Astra
import type { World } from "@mortgage/content/mortgage/world";
import { type Answer, queueAnswer } from "@mortgage/content/reusable-kyc/decisions";
import { oneTimeGrant } from "@mortgage/pod-runtime";

/** Called synchronously by either wallet screen, before run() queues for the grant lock. */
export function walletAnswer(request: string, answer: Answer) {
  const ticket = queueAnswer(request, answer);
  return async (world: World) => {
    const { answerOneTimeRead } = await import("@mortgage/content/reusable-kyc/journey");
    await answerOneTimeRead(world, ticket, oneTimeGrant);
  };
}

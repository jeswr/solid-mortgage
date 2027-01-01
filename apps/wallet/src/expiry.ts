// AUTHORED-BY Claude Opus 5.6
// AUTHORED-BY Codex GPT-6
/**
 * What each holder's wallet ends when the simulated day moves. Web Access Control has no expiry,
 * so an end date a screen shows is only true because the wallet applies it: every grant given to
 * an end date needs a pass here. A pass only ever removes access.
 *
 * Loaded at the point of use: the grant modules bring the RDF and signing libraries.
 */
import type { World } from "@mortgage/content/mortgage/world";
import type { HolderId } from "@mortgage/demo-kit/registry";
import { setDay } from "@mortgage/pod-runtime";

type Pass = (world: World) => Promise<unknown>;

const PASSES: Readonly<Partial<Record<HolderId, Pass>>> = {
  async alex(world) {
    const { oneTimeState, recordOneTimeUsed } = await import(
      "@mortgage/content/reusable-kyc/grants"
    );
    // First, so a grant its one read already closed goes on record as used, not as run out.
    await recordOneTimeUsed(world, "00:04");
    await oneTimeState({ ...world, setDay });
    const { agents } = await import("@mortgage/content/mortgage/journey");
    await agents.walletApplyExpiries(world);
  },
  async maya(world) {
    const { applyLendingExpiries } = await import("@mortgage/content/small-dollar-lending/grants");
    await applyLendingExpiries(world, "09:00");
  },
  async northwind(world) {
    const { expireKybGrants } = await import("@mortgage/content/business-kyb/grants");
    await expireKybGrants(world);
    // The sharing screen resumes an interrupted withdrawal before expiring the
    // application. Use that same pass when the wallet clock advances first.
    const { loanGrantRows } = await import("@mortgage/content/small-business-loan/journey");
    const today = { ...world, setDay };
    await loanGrantRows(today);
  },
  async rosa(world) {
    const { expireMedGrants } = await import("@mortgage/content/medication-handover/grants");
    await expireMedGrants(world);
  },
};

/** End every grant of `holder` whose end has passed on `world`'s day. */
export async function applyHolderExpiries(holder: HolderId, world: World): Promise<void> {
  await PASSES[holder]?.(world);
}

/** Holders with an expiry pass (a test checks that every registered holder has one). */
export const EXPIRY_HOLDERS = Object.keys(PASSES) as HolderId[];

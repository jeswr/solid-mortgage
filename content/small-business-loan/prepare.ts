// AUTHORED-BY Claude Opus 5.5
/**
 * Where the small business loan starts: after demo 3. The site has one seed (the mortgage's) and
 * the welcome page's "Try it yourself" resets the pods, so a visitor who starts here finds no
 * Northwind credentials. The first step brings the pods to demo 3's due diligence state, once:
 *
 * - Halyard LEI Services' identity, officer and ownership credentials in Northwind's
 *   `credentials/` drawer, issued on demo 3's register day by demo 3's own functions (with their
 *   issuance records and status lists), so Brackenridge checks exactly what demo 3 issued;
 * - Northwind's inbox (any signed-in agent may add to it) and Brackenridge's;
 * - the Department of Revenue's key and status list (State Online Services' issuer, shared with
 *   the moving-house demo).
 *
 * - the sale of demo 3's step 9, recorded and the ownership credential re-issued, so the owners
 *   and the date Brackenridge sees are the ones demo 3 ends with.
 *
 * Demo 3's grants and due diligence record are not replayed: the loan reuses the credentials, not
 * the earlier banks' access. A visitor who played demo 3 first keeps its state;
 * each part checks the pod first, so running this twice changes nothing.
 */

import {
  issueIdentity,
  issueOfficers,
  issueOwnership,
  prepareBusinessKyb,
  recordSale,
} from "../business-kyb/journey.js";
import { issuedVersions } from "../business-kyb/register.js";
import { statusListUrl } from "../mortgage/issuers.js";
import { podUrl, statusOf, type World } from "../mortgage/world.js";
import { queuePreparation } from "../steps.js";
import { DAY, HOLDER, PATHS } from "./facts.js";
import { ensureInbox } from "./grants.js";
import { ensureStateIssuer } from "./tax.js";

const on = (world: World, day: number): World => ({ ...world, day });

/** Is the story's starting point in the pods? */
export async function isPrepared(world: World): Promise<boolean> {
  const [ownership, state, versions] = await Promise.all([
    statusOf(world.fetchAs(HOLDER), podUrl(world, HOLDER, PATHS.ownership)),
    statusOf(world.fetchAs("state"), statusListUrl(world, "state")),
    issuedVersions(world, "beneficial-ownership"),
  ]);
  return ownership === 200 && state === 200 && versions.length >= 2;
}

/**
 * Bring the pods to demo 3's register records as the sale left them. Returns `false` when they were already there.
 * Runs as the visitor's own browser (every owner's fetch), never by an organisation agent.
 */
export const prepareSmallBusinessLoan = queuePreparation(async (world) => {
  if (await isPrepared(world)) return false;
  const register = on(world, DAY.register);
  await prepareBusinessKyb(register);
  await issueIdentity(register);
  await issueOfficers(register);
  await issueOwnership(register);
  await recordSale(on(world, DAY.sale));
  await ensureInbox(world);
  await ensureStateIssuer(on(world, DAY.cashFlow));
  world.note({
    kind: "org-to-org",
    org: "wallet",
    refs: [podUrl(world, HOLDER, PATHS.identity), podUrl(world, HOLDER, PATHS.ownership)],
    text: "Northwind starts this demo with three signed records from the business register. They show the company's identity, who can sign for it and who owns it after the sale.",
  });
  return true;
});

// AUTHORED-BY Claude Opus 5.6
/**
 * The story clock for what Alex may do at any point: change the report, end Wrenfield's access,
 * give it again. The tour's own events have fixed times (`journey.ts`). These have none, so each
 * takes the moment after the last thing on record, and the claim log, the consent records and the
 * documents stay in the order things happened.
 */
import type { World } from "../mortgage/world.js";
import { parseCaseLog } from "./case-log.js";
import { readClaimFile } from "./claim.js";
import { motorGrants } from "./grants.js";
import { readInsurerCase } from "./insurer.js";

export const minutesAfter = (moment: Date, minutes: number): Date =>
  new Date(moment.getTime() + minutes * 60_000);

/** Two minutes after the last thing on record, or nine o'clock on the world's day if that is later. */
export async function nextMoment(world: World): Promise<Date> {
  const file = await readClaimFile(world);
  const known = [
    file.incident?.created,
    file.damageReport?.created,
    file.estimate?.created,
    file.invoice?.created,
    file.settlement?.issued,
    ...(await motorGrants(world)).map((grant) => grant.since),
    ...parseCaseLog((await readInsurerCase(world))?.description).map((line) => line.at),
  ].flatMap((moment) => (moment === undefined ? [] : [moment.getTime() + 120_000]));
  return new Date(Math.max(world.calendar.clock(world.day, "09:00").getTime(), ...known));
}

/** `moment` as the grant functions take it: a world on its day, and the time. */
export function onMoment<W extends World>(world: W, moment: Date): [W, string] {
  return [{ ...world, day: world.calendar.dayOf(moment) }, moment.toISOString().slice(11, 16)];
}

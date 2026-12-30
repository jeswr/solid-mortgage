// AUTHORED-BY Claude Opus 5.5
/**
 * Grant Y1 (flows.md section 8, step 2): Pennant may read one resource, Alex's KYC attestation,
 * once, within an hour, for identity verification. It is the narrowest grant in these demos.
 *
 * It is written like every other grant (`../mortgage/grants.ts`): Pennant appends an ODRL request
 * to Alex's inbox; Alex's wallet approves it, which writes the agreement in `policies/` (with an
 * `odrl:count` of 1 and an end one hour later), a DPV consent record in `consents/` and the ACL
 * change. WAC cannot say "once", so the wallet also registers the grant with the pod runtime's
 * one-time-grant service before the rule is written: after Pennant's first successful read the
 * runtime closes the rule as Alex's wallet, and the pod server refuses the next read (step 5).
 * The registration is also the evidence of that read: it is made before anything else is written,
 * and only the read takes it away. No rule and no registration means "read"; no rule with the
 * registration still there means the approval broke off before Pennant could read.
 *
 * The runtime service is reached through the function the page passes in (`GrantOneTime`), so
 * content does not depend on the pod runtime.
 */

import {
  AccessAgreement,
  buildAccessRequest,
  ConsentReceipt,
  DPV,
  type PermissionInit,
} from "@mortgage/data-model";
import { ACL } from "@solid/object/vocabulary";
import { DataFactory } from "n3";
import { locked } from "../mortgage/grant-lock.js";
import {
  type ApprovalResult,
  approveRequest,
  endGrant,
  type GrantRecord,
  grantRecords,
  membersOf,
  notYetInForce,
  readAcl,
  syncAcls,
  writeConsent,
} from "../mortgage/grants.js";
import {
  at,
  PodRequestError,
  podUrl,
  postResource,
  readDataset,
  statusOf,
  type World,
  webid,
} from "../mortgage/world.js";
import { atDeadline, type StepWorld } from "../steps.js";
import { ATTESTATION_PATH, attestationUrl } from "./attestation.js";
import { ifPresent } from "./decisions.js";
import { GRANT_CODE, GRANT_WINDOW_MINUTES } from "./facts.js";

const CARD = "card-issuer" as const;

export { ONE_TIME_READ } from "./decisions.js";
export const DECLINE_PENDING = "one-time-identity-pending";

/** The Lens handle of the grant's agreement. */
export const POLICY_PATH = `policies/${GRANT_CODE.toLowerCase()}`;
export const PURPOSE = DPV.IdentityVerification;
export { PURPOSE_TEXT } from "./facts.js";
export const UNTIL_LABEL = `Once, within ${GRANT_WINDOW_MINUTES} minutes`;

/** Register `agent`'s access to `resource` as one-time with the pod runtime (as the pod owner). */
export type GrantOneTime = (input: { resource: string; agent: string }) => Promise<unknown>;

export function policyUrl(world: Pick<World, "podOrigin">): string {
  return podUrl(world, "alex", POLICY_PATH);
}

/** Y1's single permission, with absolute targets and the end an hour after `time`. */
export function oneTimePermission(world: World, time: string): PermissionInit {
  const start = at(world, time);
  return {
    assignee: webid(world, CARD),
    end: { until: new Date(start.getTime() + GRANT_WINDOW_MINUTES * 60_000) },
    maxUses: 1,
    modes: ["Read"],
    purpose: PURPOSE,
    targets: [attestationUrl(world)],
  };
}

/**
 * Pennant asks: it appends the request to Alex's inbox, which any signed-in agent may do and
 * nobody but Alex may read. Returns the request's URL (the server picks its name).
 */
export function requestVerifiedIdentity(world: World, time: string): Promise<string> {
  return postResource(
    world.fetchAs(CARD),
    podUrl(world, "alex", "inbox/"),
    `request-${GRANT_CODE.toLowerCase()}`,
    (iri) =>
      buildAccessRequest({
        assignee: webid(world, CARD),
        assigner: webid(world, "alex"),
        description:
          "Read your identity statement from Alder Bank once, to verify your identity for a card application",
        grantCode: GRANT_CODE,
        iri,
        issued: at(world, time),
        name: "Use verified identity",
        permissions: [oneTimePermission(world, time)],
      }),
  );
}

/** Is the request at `url` a one-time request of this demo, in the shape the wallet expects? */
export async function readOneTimeRequest(
  world: World,
  url: string,
  time = "10:21",
): Promise<{ agreement: AccessAgreement; expired: boolean; reason?: string }> {
  const dataset = await readDataset(world.fetchAs("alex"), url);
  // The request and the agreement share their accessors; the agreement class reads both.
  const request = new AccessAgreement(url, dataset, DataFactory);
  const permissions = request.permissions;
  const only = permissions[0];
  let reason: string | undefined;
  if (request.grantCode !== GRANT_CODE)
    reason = "not a request for one read of the identity statement";
  else if (permissions.length !== 1 || only === undefined) reason = "more than one permission";
  else if (only.maxUses !== 1) reason = "not limited to one use";
  else if (only.modes.join(",") !== "Read") reason = "asks for more than reading";
  else if ([...only.targetIris].join(" ") !== attestationUrl(world)) {
    reason = "names something other than the identity statement";
  } else if (only.assigneeIri !== webid(world, CARD)) reason = "not for Pennant";
  const end = only?.end;
  const expired = !!end && "until" in end && end.until <= at(world, time);
  return { agreement: request, expired, ...(reason === undefined ? {} : { reason }) };
}

/**
 * Alex approves in the wallet. The request must be exactly Y1's shape (one read of the
 * attestation, once, by Pennant). The one-time grant is registered with the runtime first, so the
 * rule is one-time from the moment it exists; then `approveRequest` writes the agreement, the
 * consent record and the ACL rule.
 */
export async function approveVerifiedIdentity(
  world: World,
  requestUrl: string,
  grantOneTime: GrantOneTime,
  time: string,
): Promise<ApprovalResult> {
  const { reason } = await readOneTimeRequest(world, requestUrl);
  if (reason !== undefined) throw new Error(`the wallet will not approve this request: ${reason}`);
  if ((await statusOf(world.fetchAs("alex"), attestationUrl(world))) !== 200) {
    throw new Error("there is no identity statement in the vault to share");
  }
  // An earlier one-time grant that was used up is closed on record first; otherwise it would still
  // count as given, and this approval would open nothing.
  await recordOneTimeUsed(world, time);
  const register = () =>
    grantOneTime({ agent: webid(world, CARD), resource: attestationUrl(world) });
  // An approval of this very request that broke off before its rule was written is finished: nobody
  // has read yet, so it still opens one read. One of an earlier request ends, and this starts afresh.
  const record = await oneTimeRecord(world);
  if (record !== undefined && (await stateOf(world, record)) === "unopened") {
    if (record.agreement.sourceIri === requestUrl) {
      await register();
      return finishApproval(world, record);
    }
    await writeConsent(world, record, DPV.ConsentExpired, "expired", time);
  }
  await register();
  return approveRequest(world, requestUrl, time, { registerOneTime: grantOneTime });
}

/** Write the rule of an approval that is on record, and registered as one-time. */
const finishApproval = locked(async function finishApproval(
  world: World,
  { code, policy }: GrantRecord,
): Promise<ApprovalResult> {
  const records = await grantRecords(world);
  const acls = await syncAcls(world, notYetInForce(records, [policy]), records, [policy]);
  const consent = podUrl(world, "alex", `consents/${GRANT_CODE.toLowerCase()}-given`);
  return { acls, code, consent, policy };
});

/**
 * Pennant's request in Alex's inbox that is still to be answered: none of its approvals has got as
 * far as opening the read.
 */
export async function openRequest(world: World): Promise<string | undefined> {
  const alex = world.fetchAs("alex");
  const inbox = await membersOf(alex, podUrl(world, "alex", "inbox/"));
  const requests = inbox.filter((url) =>
    url.split("/").at(-1)?.startsWith(`request-${GRANT_CODE.toLowerCase()}`),
  );
  if (requests.length === 0) return undefined;
  // Only the latest approval is on record: once one has opened, every request so far is answered.
  return ["none", "unopened"].includes(await oneTimeState(world)) ? requests.at(-1) : undefined;
}

/** Y1 as the pod records it, if it has been approved. */
export async function oneTimeRecord(world: World): Promise<GrantRecord | undefined> {
  return (await grantRecords(world)).find((record) => record.policy === policyUrl(world));
}

/** Does the attestation's ACL document still give Pennant a rule? */
export async function pennantHasRule(world: World): Promise<boolean> {
  const aclUrl = `${attestationUrl(world)}.acl`;
  const alex = world.fetchAs("alex");
  const rules = await ifPresent(readAcl(alex, aclUrl));
  const pennant = webid(world, CARD);
  return (rules ?? []).some(
    (rule) =>
      rule.agent.has(pennant) && rule.accessTo === attestationUrl(world) && rule.mode.has(ACL.Read),
  );
}

/** The agreement can change before the new consent is filed. Only a newer *given* receipt
 * can confirm a new approval. The date of a use or withdrawal belongs to the old grant. */
export async function consentTime(
  world: World,
  kind: "given" | "used",
): Promise<number | undefined> {
  const url = podUrl(world, "alex", `consents/${GRANT_CODE.toLowerCase()}-${kind}`);
  const data = await ifPresent(readDataset(world.fetchAs("alex"), url));
  if (!data) return;
  return new ConsentReceipt(url, data, DataFactory).issued.getTime();
}

/** Is Pennant's one read still registered with the pod runtime? Its first read takes this away. */
async function readPending(world: World): Promise<boolean> {
  const url = new URL("/pods/.runtime/one-time-grants", world.podOrigin).href;
  const response = await world.fetchAs("alex")(url);
  if (!response.ok) throw new PodRequestError("GET", url, response.status);
  const { grants } = (await response.json()) as { grants: { agent: string; path: string }[] };
  return grants.some(
    (grant) => grant.agent === webid(world, CARD) && grant.path === `/${ATTESTATION_PATH}`,
  );
}

/**
 * What Alex's wallet shows about Y1. `unopened`: approved, but the approval broke off before the
 * access rule was written, so Pennant never could read.
 */
export type OneTimeState = "none" | "open" | "used" | "ended" | "unopened";

export const oneTimeAccess = locked(async function oneTimeAccess(
  world: StepWorld,
  time: string = "00:00",
): Promise<{ sharing: OneTimeState; record?: GrantRecord }> {
  const record = await oneTimeRecord(world);
  if (record?.state !== "active" && (await pennantHasRule(world)))
    throw new Error("The access rule does not match the wallet's records.");
  if (record === undefined) return { sharing: "none" };
  const state = await stateOf(world, record);
  // A read already made stays a read. For an unused approval the wallet applies the
  // deadline in the agreement, even when the clock jumped to a later step or day.
  const end = record.agreement.permissions[0]?.end;
  if (
    (state === "open" || state === "unopened") &&
    end &&
    "until" in end &&
    end.until <= at(world, time)
  ) {
    await atDeadline(world, end.until, (due, when) =>
      endGrant(due, record.code, DPV.ConsentExpired, "expired", when),
    );
    return { sharing: "ended", record };
  }
  return { sharing: state, record };
});

export async function oneTimeState(world: StepWorld, time?: string): Promise<OneTimeState> {
  return (await oneTimeAccess(world, time)).sharing;
}

async function stateOf(world: World, record: GrantRecord): Promise<OneTimeState> {
  if (record.state === "expired")
    return (await consentTime(world, "used")) === record.since.getTime() ? "used" : "ended";
  if (record.state !== "active") return "ended";
  if (await pennantHasRule(world)) return "open";
  return (await readPending(world)) ? "unopened" : "used";
}

/**
 * The wallet's bookkeeping after the runtime closed Y1: the agreement is still on record as
 * given, so the wallet adds an "expired" consent record and recomputation never reopens the
 * rule. Writes only when Y1 is on record as active and its one read was made.
 * Returns the consent record's URL, or `undefined` when there was nothing to record.
 */
export async function recordOneTimeUsed(world: World, time: string): Promise<string | undefined> {
  const record = await oneTimeRecord(world);
  if (record === undefined || record.state !== "active") return undefined;
  if ((await stateOf(world, record)) !== "used") return undefined;
  return writeConsent(world, record, DPV.ConsentExpired, "used", time);
}

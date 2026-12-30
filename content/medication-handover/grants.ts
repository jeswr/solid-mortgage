// AUTHORED-BY Claude Opus 5.5
/**
 * The four grants of flows.md section 5, on Rosa's pod:
 *
 * - M1 (given at admission): Riverbend General Hospital reads and writes Rosa's health drawers
 *   during the stay. It ends on the afternoon of the discharge day; the wallet applies the end
 *   when Rosa next approves something.
 * - M2: Corner Dispensary reads her medicines and allergies, and records what it supplies.
 * - M3: Larch Lane Family Practice reads and updates her health record.
 * - M4: Alex, her son and carer, reads her medicines and allergies, with all that the medicines
 *   drawer holds: prescriptions, what the pharmacy supplied and the reasons for changes.
 *
 * A grant is written as the mortgage writes one (`../mortgage/grants.ts`): an ODRL agreement in
 * `policies/`, a DPV consent record in `consents/`, and the ACL documents recomputed from every
 * agreement on record. Those helpers are written for Alex's pod, so the same steps are repeated
 * here for Rosa's (the pod owner is the only difference). The wallet then tells each grantee by
 * appending a copy of its agreement to the grantee's inbox; a withdrawal is told the same way,
 * with a copy of the "withdrawn" consent record.
 */

import {
  AccessAgreement,
  type AccessModeName,
  AccessRequest,
  buildAccessAgreement,
  buildAccessRequest,
  buildConsentReceipt,
  ConsentReceipt,
  DPV,
  type GrantEnd,
  type PermissionInit,
  permissionInits,
} from "@mortgage/data-model";
import { wasDeclined } from "@mortgage/demo-kit/declined";
import type { PodOwner } from "@mortgage/demo-kit/registry";
import { DataFactory } from "n3";
import { ACL, type AclRule } from "../mortgage/acl.js";
import { locked } from "../mortgage/grant-lock.js";
import {
  aclSync,
  endGrantInOrder,
  type GrantRecord,
  type GrantState,
  managedAgents,
  membersOf,
  notYetInForce,
  readAcl,
  writeAclDocument,
} from "../mortgage/grants.js";
import {
  at,
  PodRequestError,
  podUrl,
  postResource,
  putResource,
  readDataset,
  statusOf,
  type World,
  webid,
} from "../mortgage/world.js";
import { CARER, DAY, HOLDER } from "./facts.js";

export type { GrantRecord };

/** Rosa's drawers. Flows.md groups them under `health/`; see `MEDICATION_DRAWERS` for why not. */
export const PATHS = Object.freeze({
  allergies: "allergies/",
  consents: "consents/",
  discharge: "discharge/",
  dispenses: "medications/dispenses/",
  inbox: "inbox/",
  medications: "medications/",
  policies: "policies/",
  provenance: "medications/provenance/",
  requests: "medications/requests/",
  summary: "discharge/summary",
});

export const MED_CODES = ["M1", "M2", "M3", "M4"] as const;
export type MedCode = (typeof MED_CODES)[number];

/** Who each grant is for. */
export type Grantee = "hospital" | "pharmacy" | "clinic" | typeof CARER;

export interface MedGrant {
  readonly code: MedCode;
  readonly to: Grantee;
  /** The grant's name, as the consent screen shows it. */
  readonly name: string;
  /** The purpose in Rosa's words. */
  readonly purpose: string;
  /** The scope in a few words, for the wallet's lists. */
  readonly scope: string;
  readonly permissions: readonly { paths: readonly string[]; modes: readonly AccessModeName[] }[];
}

const HEALTH_DRAWERS = [PATHS.medications, PATHS.allergies, PATHS.discharge];

export const MED_GRANTS: Readonly<Record<MedCode, MedGrant>> = Object.freeze({
  M1: {
    code: "M1",
    name: "Riverbend General Hospital keeps my record during my stay",
    permissions: [{ modes: ["Read", "Write"], paths: HEALTH_DRAWERS }],
    purpose: "Care during my hospital stay",
    scope: "Read and update medicines, allergies and discharge summary, for the stay only",
    to: "hospital",
  },
  M2: {
    code: "M2",
    name: "Corner Dispensary dispenses my medicines",
    permissions: [
      { modes: ["Read"], paths: [PATHS.medications, PATHS.allergies] },
      { modes: ["Write"], paths: [PATHS.dispenses] },
    ],
    purpose: "Dispensing my medicines",
    scope:
      "Read medicines, prescriptions and allergies, and record what it supplies. Not the discharge summary",
    to: "pharmacy",
  },
  M3: {
    code: "M3",
    name: "Larch Lane Family Practice keeps my record up to date",
    permissions: [{ modes: ["Read", "Write"], paths: HEALTH_DRAWERS }],
    purpose: "My ongoing care",
    scope: "Read and update medicines, allergies and discharge summary",
    to: "clinic",
  },
  M4: {
    code: "M4",
    name: "Alex can see my medicines and allergies",
    permissions: [{ modes: ["Read"], paths: [PATHS.medications, PATHS.allergies] }],
    purpose: "Helping me with my care",
    scope:
      "Read medicines, prescriptions, allergies, what the pharmacy supplied and the reason for each change. Cannot change anything",
    to: CARER,
  },
});

/** The DPV purpose every M grant carries: providing the service (care) Rosa asked for. */
export const PURPOSE = DPV.ServiceProvision;
export const UNTIL_WITHDRAWN = "Until withdrawn";
export const M1_UNTIL_LABEL = "Ends on the afternoon of discharge";
/** When M1 ends: 14:00 on the discharge day. */
export const M1_END_TIME = "14:00";

export function isMedCode(value: string): value is MedCode {
  return (MED_CODES as readonly string[]).includes(value);
}

export function codeFor(to: Grantee): MedCode {
  const code = MED_CODES.find((candidate) => MED_GRANTS[candidate].to === to);
  if (code === undefined) throw new Error(`no grant for ${to}`);
  return code;
}

const slugOf = (code: string) => code.toLowerCase();

export function rosaUrl(world: Pick<World, "podOrigin">, path = ""): string {
  return podUrl(world, HOLDER, path);
}

export function medPolicyUrl(world: Pick<World, "podOrigin">, code: MedCode): string {
  return rosaUrl(world, `${PATHS.policies}${slugOf(code)}`);
}

function endOf(world: World, code: MedCode): GrantEnd | undefined {
  if (code !== "M1") return undefined;
  return { until: world.calendar.clock(DAY.discharge, M1_END_TIME) };
}

/** A grant's permissions, with absolute targets. */
export function medPermissions(world: World, code: MedCode): PermissionInit[] {
  const spec = MED_GRANTS[code];
  const end = endOf(world, code);
  return spec.permissions.map((permission) => ({
    assignee: webid(world, spec.to),
    modes: permission.modes,
    purpose: PURPOSE,
    targets: permission.paths.map((path) => rosaUrl(world, path)),
    ...(end === undefined ? {} : { end }),
  }));
}

// --- Inbox notices -------------------------------------------------------------------------------

/** Inbox slugs: a request to Rosa, an agreement copy to a grantee, a withdrawal to a grantee. */
export const REQUEST_SLUG_PREFIX = "medication-request-";
export const GRANT_NOTICE_PREFIX = "medication-grant-";
export const WITHDRAWAL_NOTICE_PREFIX = "medication-withdrawn-";

const nameOf = (path: string) => path.split("?")[0]?.split("/").filter(Boolean).at(-1) ?? "";

export function isGrantNotice(path: string): boolean {
  return nameOf(path).startsWith(GRANT_NOTICE_PREFIX);
}
export function isWithdrawalNotice(path: string): boolean {
  return nameOf(path).startsWith(WITHDRAWAL_NOTICE_PREFIX);
}
export function isMedicationRequest(path: string): boolean {
  return nameOf(path).startsWith(REQUEST_SLUG_PREFIX);
}

/**
 * The organisation asks: it appends an ODRL request to Rosa's inbox (any signed-in agent may;
 * only Rosa may read it). Returns the request's URL.
 */
export async function requestMedAccess(world: World, code: MedCode, time: string): Promise<string> {
  const spec = MED_GRANTS[code];
  return postResource(
    world.fetchAs(spec.to),
    rosaUrl(world, PATHS.inbox),
    `${REQUEST_SLUG_PREFIX}${slugOf(code)}`,
    (iri) =>
      buildAccessRequest({
        assignee: webid(world, spec.to),
        assigner: webid(world, HOLDER),
        description: spec.purpose,
        grantCode: code,
        iri,
        issued: at(world, time),
        name: spec.name,
        permissions: medPermissions(world, code),
      }),
  );
}

/** The access requests waiting in Rosa's inbox, read as Rosa. */
export async function pendingRequests(world: World): Promise<AccessRequest[]> {
  const rosa = world.fetchAs(HOLDER);
  const requests: AccessRequest[] = [];
  for (const url of await membersOf(rosa, rosaUrl(world, PATHS.inbox))) {
    if (!isMedicationRequest(url)) continue;
    requests.push(new AccessRequest(url, await readDataset(rosa, url), DataFactory));
  }
  return requests.sort((a, b) => a.grantCode.localeCompare(b.grantCode));
}

// --- Grants on record ----------------------------------------------------------------------------

/** Every M grant on record in Rosa's pod, with the state its latest consent record gives it. */
export async function medGrants(world: World): Promise<GrantRecord[]> {
  const rosa = world.fetchAs(HOLDER);
  const latest = new Map<string, ConsentReceipt>();
  for (const url of await membersOf(rosa, rosaUrl(world, PATHS.consents))) {
    const receipt = new ConsentReceipt(url, await readDataset(rosa, url), DataFactory);
    const policy = receipt.policyIri;
    if (policy === undefined) continue;
    const current = latest.get(policy);
    if (current === undefined || current.issued.getTime() < receipt.issued.getTime()) {
      latest.set(policy, receipt);
    }
  }
  const records: GrantRecord[] = [];
  for (const policy of await membersOf(rosa, rosaUrl(world, PATHS.policies))) {
    const agreement = new AccessAgreement(policy, await readDataset(rosa, policy), DataFactory);
    const receipt = latest.get(policy);
    if (receipt === undefined) continue;
    const state: GrantState =
      receipt.consentStatus === DPV.ConsentGiven
        ? "active"
        : receipt.consentStatus === DPV.ConsentExpired
          ? "expired"
          : "revoked";
    records.push({ agreement, code: agreement.grantCode, policy, since: receipt.issued, state });
  }
  return records.sort((a, b) => a.code.localeCompare(b.code));
}

// --- ACL computation (as `../mortgage/grants.ts`, for Rosa's pod) --------------------------------

interface Rule extends AclRule {
  readonly agent: string;
}

const isContainer = (target: string) => target.endsWith("/");

function targetsOf(records: readonly GrantRecord[]): string[] {
  const targets = new Set<string>();
  for (const record of records) {
    for (const permission of record.agreement.permissions) {
      for (const target of permission.targetIris) targets.add(target);
    }
  }
  return [...targets].sort();
}

function directRules(records: readonly GrantRecord[], target: string): Rule[] {
  const rules: Rule[] = [];
  for (const record of records) {
    if (record.state !== "active") continue;
    for (const permission of record.agreement.permissions) {
      if (!permission.targetIris.has(target)) continue;
      const modes = permission.modes;
      rules.push({
        agent: permission.assigneeIri,
        inheritable: isContainer(target) && (modes.includes("Read") || modes.includes("Write")),
        modes,
      });
    }
  }
  return rules;
}

/** The nearest ACL document wins, so a descendant's document repeats its ancestor's inheritable rules. */
function rulesFor(
  records: readonly GrantRecord[],
  targets: readonly string[],
  target: string,
): Rule[] {
  const ancestor = targets
    .filter((other) => other !== target && isContainer(other) && target.startsWith(other))
    .sort((a, b) => b.length - a.length)[0];
  const inherited =
    ancestor === undefined
      ? []
      : rulesFor(records, targets, ancestor).filter((rule) => rule.inheritable);
  return [...inherited, ...directRules(records, target)];
}

function fingerprint(rules: readonly Rule[]): string {
  return rules
    .map((rule) => `${rule.agent} ${[...rule.modes].sort().join(",")} ${rule.inheritable}`)
    .sort()
    .join("\n");
}

/**
 * Bring Rosa's ACL documents in line with the grants on record, writing only the documents whose
 * rules changed. Targets are written in path order, so `medications/dispenses/` comes last.
 */
export async function syncMedAcls(
  world: World,
  before: readonly GrantRecord[],
  after: readonly GrantRecord[],
  /** The grants on record now, as `after` would be: read again when a write must be recomputed. */
  reload: () => Promise<readonly GrantRecord[]> = () => medGrants(world),
): Promise<string[]> {
  const rosa = world.fetchAs(HOLDER);
  const beforeTargets = targetsOf(before);
  const afterTargets = targetsOf(after);
  const sync = aclSync(
    rosa,
    podUrl(world, HOLDER, ""),
    webid(world, HOLDER),
    managedAgents(before, after),
  );
  let current = after;
  const refresh = (target: string) => async () => {
    current = await reload();
    return rulesFor(current, targetsOf(current), target);
  };
  const written: string[] = [];
  for (const target of afterTargets) {
    const rules = rulesFor(current, targetsOf(current), target);
    if (
      beforeTargets.includes(target) &&
      fingerprint(rulesFor(before, beforeTargets, target)) === fingerprint(rules)
    ) {
      continue;
    }
    await writeAclDocument(sync, target, rules, refresh(target));
    written.push(`${target}.acl`);
  }
  return written;
}

function consentFor(
  world: World,
  record: { agreement: AccessAgreement; policy: string; code: string; since?: Date },
  status: string,
  suffix: string,
  time: string | Date,
  iri = rosaUrl(world, `${PATHS.consents}${slugOf(record.code)}-${suffix}`),
): ConsentReceipt {
  // A grant's state is its latest consent record, so a new one is always later than the last.
  // A copy in another inbox carries the original timestamp, even on a later day.
  const asked = typeof time === "string" ? at(world, time) : time;
  const issued =
    typeof time === "string" &&
    record.since !== undefined &&
    asked.getTime() <= record.since.getTime()
      ? new Date(record.since.getTime() + 60_000)
      : asked;
  const targets = [
    ...new Set(record.agreement.permissions.flatMap((permission) => [...permission.targetIris])),
  ].sort();
  const [first, ...rest] = targets;
  if (first === undefined) throw new Error(`${record.code} names no resource`);
  return buildConsentReceipt({
    consentStatus: status,
    dataController: record.agreement.assigneeIri,
    dataSubject: webid(world, HOLDER),
    iri,
    issued,
    moreTargets: rest,
    policy: record.policy,
    purpose: record.agreement.permissions[0]?.purposeIri ?? PURPOSE,
    target: first,
  });
}

/** Write a grant's agreement in `policies/` and read it back. */
async function writeAgreement(
  world: World,
  code: MedCode,
  time: string,
  source?: string,
): Promise<AccessAgreement> {
  const rosa = world.fetchAs(HOLDER);
  const spec = MED_GRANTS[code];
  const policy = medPolicyUrl(world, code);
  await putResource(
    rosa,
    buildAccessAgreement({
      assignee: webid(world, spec.to),
      assigner: webid(world, HOLDER),
      description: spec.purpose,
      grantCode: code,
      iri: policy,
      issued: at(world, time),
      name: spec.name,
      permissions: medPermissions(world, code),
      ...(source === undefined ? {} : { source }),
    }),
  );
  return new AccessAgreement(policy, await readDataset(rosa, policy), DataFactory);
}

/**
 * M1, given at admission (the start state, written by `prepare.ts`). Given already, only its access
 * rules are written again: a page may have closed before they were.
 */
export const giveAdmissionGrant = locked(async function giveAdmissionGrant(
  world: World,
  time: string,
): Promise<string[]> {
  const before = await medGrants(world);
  const policy = medPolicyUrl(world, "M1");
  if (before.some((record) => record.policy === policy))
    return syncMedAcls(world, notYetInForce(before, [policy]), before);
  const agreement = await writeAgreement(world, "M1", time);
  await putResource(
    world.fetchAs(HOLDER),
    consentFor(world, { agreement, code: "M1", policy }, DPV.ConsentGiven, "given", time),
  );
  return syncMedAcls(world, before, await medGrants(world));
});

/**
 * End every active grant whose end has passed by `time`, in `endGrantInOrder`'s order: the ACL
 * documents as if the grants were already recorded as expired, and their "expired" consent
 * records only once access is gone. Returns the records as they stand after it.
 */
async function endPassedGrants(
  world: World,
  before: readonly GrantRecord[],
  time: string,
): Promise<{ acls: string[]; expired: MedCode[]; records: readonly GrantRecord[] }> {
  const now = at(world, time).getTime();
  const passed = before.filter(
    (record) =>
      record.state === "active" &&
      isMedCode(record.code) &&
      record.agreement.permissions.some(
        ({ end }) => end !== undefined && "until" in end && end.until.getTime() <= now,
      ),
  );
  const expired = passed.map((record) => record.code as MedCode);
  const { acls, records } = await endTogether(world, before, passed, time);
  return { acls, expired, records };
}

/** Close a group together. Recomputing after closing just one could open another incomplete grant. */
async function endTogether(
  world: World,
  before: readonly GrantRecord[],
  closing: readonly GrantRecord[],
  time: string,
) {
  if (!closing.length) return { acls: [], records: before };
  // Only the stay has an end date. The other three end by withdrawal.
  const state = (record: GrantRecord) =>
    record.code === "M1" ? ("expired" as const) : ("revoked" as const);
  const policies = new Set(closing.map((record) => record.policy));
  const end = (records: readonly GrantRecord[]) =>
    records.map((record) =>
      policies.has(record.policy) ? { ...record, state: state(record) } : record,
    );
  const records = end(before);
  const acls = await syncMedAcls(world, before, records, async () => end(await medGrants(world)));
  for (const record of closing) {
    const receipt =
      state(record) === "expired"
        ? consentFor(world, record, DPV.ConsentExpired, "expired", time)
        : consentFor(world, record, DPV.ConsentWithdrawn, "withdrawn", time);
    await putResource(world.fetchAs(HOLDER), receipt);
  }
  return { acls, records };
}

/**
 * Rosa's view of sharing. Wait for any other tab to finish. A receipt alone cannot tell an
 * interrupted approval from an interrupted withdrawal. Never restore access in either case.
 * Check the same rules the wallet writes, including inherited rules on the dispensing folder.
 */
export const reviewMedGrants = locked(async function reviewMedGrants(world: World) {
  const records = await medGrants(world);
  const targets = targetsOf(records);
  const incomplete = new Set<string>();
  for (const target of targets) {
    const rules = await readAcl(world.fetchAs(HOLDER), `${target}.acl`).catch((error: unknown) => {
      if (error instanceof PodRequestError && error.status === 404) return undefined;
      throw error;
    });
    // Without a separate document the parent's rules still apply.
    const expected = rules ? rulesFor(records, targets, target) : directRules(records, target);
    for (const { agent, modes } of expected) {
      if (
        !rules?.some(
          (rule) =>
            rule.agent.has(agent) &&
            rule.accessTo === target &&
            rule.default === target &&
            modes.every((mode) => rule.mode.has(`${ACL}${mode}`)),
        )
      ) {
        incomplete.add(agent);
      }
    }
  }
  const broken = records.filter(
    (record) =>
      record.state === "active" &&
      (wasDeclined(record.code) || incomplete.has(record.agreement.assigneeIri)),
  );
  if (broken.length) {
    const today = { ...world, day: Math.max(world.day, DAY.discharge) };
    await endTogether(today, records, broken, "14:30");
  }
  const current = broken.length ? await medGrants(world) : records;
  // A tab can also close between the last receipt and the POST to the recipient.
  for (const record of current) {
    if (record.state === "revoked") await notifyIfMissing(world, record);
  }
  return current;
});

/**
 * Rosa's wallet ends the hospital's access once the stay is over: the afternoon of discharge has
 * passed and the signed discharge summary is in her vault. Until it is signed she is still in
 * hospital, whatever day a visitor's clock shows. Returns the codes that ended.
 */
export const expireMedGrants = locked(async function expireMedGrants(
  world: World,
  time: string = "00:05",
): Promise<MedCode[]> {
  if ((await statusOf(world.fetchAs(HOLDER), rosaUrl(world, PATHS.summary))) !== 200) return [];
  return (await endPassedGrants(world, await medGrants(world), time)).expired;
});

export interface MedApproval {
  /** Codes given now. */
  readonly given: MedCode[];
  /** Codes whose end the wallet applied first. */
  readonly expired: MedCode[];
  /** Where each grantee's copy of its agreement landed. */
  readonly notices: string[];
  /** The ACL documents written, in order. */
  readonly acls: string[];
}

/**
 * Rosa approves the waiting requests and adds Alex as her carer, in one press:
 *
 * 1. any grant whose end has passed (M1, once the discharge is signed) is ended: its rules leave the ACL
 *    documents first and its "expired" consent record follows, so a grant is never recorded as
 *    ended while its access is still in force;
 * 2. one agreement and one consent record per new grant (M2 and M3 answer the requests in her
 *    inbox; M4 is Rosa's own);
 * 3. a copy of each agreement to the grantee's inbox;
 * 4. one ACL recomputation for the new grants.
 */
export const approveMedGrants = locked(async function approveMedGrants(
  world: World,
  codes: readonly MedCode[],
  time: string,
): Promise<MedApproval> {
  const rosa = world.fetchAs(HOLDER);
  const before = await medGrants(world);
  // The hospital's access outlasts its end time while the discharge is not signed (expireMedGrants).
  const home = (await statusOf(rosa, rosaUrl(world, PATHS.summary))) === 200;
  const {
    acls,
    expired,
    records: base,
  } = home
    ? await endPassedGrants(world, before, time)
    : { acls: [], expired: [], records: before };
  const requests = await pendingRequests(world);
  const given: { code: MedCode; agreement: AccessAgreement }[] = [];
  const again: string[] = [];
  for (const code of codes) {
    if (wasDeclined(code)) continue;
    const policy = medPolicyUrl(world, code);
    if (before.some((record) => record.policy === policy && record.state === "active")) {
      // Approved before, but its ACL write may not have finished: written again below.
      again.push(policy);
      continue;
    }
    const request = requests.find((candidate) => candidate.grantCode === code);
    const agreement = await writeAgreement(world, code, time, request?.value);
    // Given again after a withdrawal: the new record must be the later one, or the grant stays ended.
    const since = before.find((record) => record.policy === policy)?.since;
    await putResource(
      rosa,
      consentFor(
        world,
        { agreement, code, policy, ...(since === undefined ? {} : { since }) },
        DPV.ConsentGiven,
        "given",
        time,
      ),
    );
    given.push({ agreement, code });
  }
  const notices: string[] = [];
  for (const { agreement, code } of given) {
    if (wasDeclined(code)) continue;
    notices.push(await tell(world, code, agreement));
  }
  // A refusal in another tab takes effect even while this tab has the lock. Leave that
  // recipient out of the update, then finish any refusal that arrived during the writes.
  const after = await medGrants(world);
  const declined = after.filter(({ code }) => wasDeclined(code)).map(({ policy }) => policy);
  acls.push(
    ...(await syncMedAcls(world, notYetInForce(base, again), notYetInForce(after, declined))),
  );
  if (after.some(({ code, state }) => state === "active" && wasDeclined(code)))
    await reviewMedGrants(world);
  return {
    acls,
    expired,
    given: given.map((entry) => entry.code).filter((code) => !wasDeclined(code)),
    notices,
  };
});

/** Rosa's wallet tells a grantee of its permission: a copy of the agreement in its inbox. */
function tell(world: World, code: MedCode, agreement: AccessAgreement): Promise<string> {
  return postResource(
    world.fetchAs(HOLDER),
    podUrl(world, MED_GRANTS[code].to, PATHS.inbox),
    `${GRANT_NOTICE_PREFIX}${slugOf(code)}`,
    (iri) =>
      buildAccessAgreement({
        assignee: agreement.assigneeIri,
        assigner: agreement.assignerIri,
        description: agreement.description,
        grantCode: code,
        iri,
        issued: agreement.issued,
        name: agreement.name,
        permissions: permissionInits(agreement),
        source: medPolicyUrl(world, code),
      }),
  );
}

/** Rosa's wallet tells a grantee that its permission has ended: a copy of the consent record. */
function tellWithdrawn(world: World, record: GrantRecord, issued: Date): Promise<string> {
  const to = isMedCode(record.code) ? MED_GRANTS[record.code].to : undefined;
  if (to === undefined) throw new Error(`${record.code} is not a grant of this story`);
  return postResource(
    world.fetchAs(HOLDER),
    podUrl(world, to, PATHS.inbox),
    `${WITHDRAWAL_NOTICE_PREFIX}${slugOf(record.code)}`,
    (iri) => consentFor(world, record, DPV.ConsentWithdrawn, "withdrawn", issued, iri),
  );
}

/**
 * The page closed after Rosa gave or withdrew a permission and before she told the organisation:
 * tell it now, unless its inbox shows that it was told. Rosa may only add to that inbox, so the
 * organisation looks for itself.
 */
export const tellIfUntold = locked(async function tellIfUntold(world: World, code: MedCode) {
  const record = (await medGrants(world)).find((candidate) => candidate.code === code);
  if (record) await notifyIfMissing(world, record);
});

async function notifyIfMissing(world: World, record: GrantRecord): Promise<void> {
  if (!isMedCode(record.code) || record.state === "expired" || (await wasTold(world, record)))
    return;
  if (record.state === "active") await tell(world, record.code, record.agreement);
  else await tellWithdrawn(world, record, record.since);
}

/** A previous withdrawal of the same permission is not evidence of this one. */
export async function wasTold(world: World, record: GrantRecord): Promise<boolean> {
  const { code } = record;
  if (!isMedCode(code)) return false;
  const { to } = MED_GRANTS[code];
  const active = record.state === "active";
  const prefix = active ? GRANT_NOTICE_PREFIX : WITHDRAWAL_NOTICE_PREFIX;
  const inbox = await membersOf(world.fetchAs(to), podUrl(world, to, PATHS.inbox));
  for (const url of inbox) {
    if (!nameOf(url).startsWith(`${prefix}${slugOf(code)}`)) continue;
    if (active) return true;
    const notice = await readWithdrawalNotice(world, to, url);
    if (notice.policyIri === record.policy && notice.issued.getTime() === record.since.getTime())
      return true;
  }
  return false;
}

/**
 * Rosa withdraws a grant: the ACL change, then (once it is written) a "withdrawn" consent record, then a copy of the
 * consent record to the grantee's inbox, so its back office learns of it. Returns the ACL
 * documents written and where the notice landed.
 */
export const withdrawMedGrant = locked(async function withdrawMedGrant(
  world: World,
  code: MedCode,
  time: string,
): Promise<{ acls: string[]; notice: string }> {
  const rosa = world.fetchAs(HOLDER);
  const before = await medGrants(world);
  const record = before.find((candidate) => candidate.code === code);
  if (record === undefined || record.state !== "active") {
    throw new Error(`${code} is not an active grant`);
  }
  const consent = consentFor(world, record, DPV.ConsentWithdrawn, "withdrawn", time);
  const acls = await endGrantInOrder(
    before,
    record,
    "revoked",
    (from, to, reload) => syncMedAcls(world, from, to, reload),
    () => putResource(rosa, consent),
    () => medGrants(world),
  );
  return { acls, notice: await tellWithdrawn(world, record, consent.issued) };
});

/** A grantee reads the copy of its agreement from its own inbox. */
export async function readGrantNotice(
  world: World,
  reader: PodOwner,
  url: string,
): Promise<AccessAgreement> {
  return new AccessAgreement(url, await readDataset(world.fetchAs(reader), url), DataFactory);
}

/** A grantee reads a withdrawal notice from its own inbox. */
export async function readWithdrawalNotice(
  world: World,
  reader: PodOwner,
  url: string,
): Promise<ConsentReceipt> {
  return new ConsentReceipt(url, await readDataset(world.fetchAs(reader), url), DataFactory);
}

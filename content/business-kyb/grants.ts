// AUTHORED-BY Claude Opus 5.5
/**
 * Northwind's two grants (flows.md section 3):
 *
 * - K1: Alder Bank reads the identity, officer and ownership credentials for customer due
 *   diligence, for one year;
 * - K2: Brackenridge Bank reads the same three for its credit decision, for 90 days.
 *
 * A grant is written exactly as the mortgage writes one (`../mortgage/grants.ts`): the bank
 * appends an ODRL request to the holder's inbox, the wallet approves it as an ODRL agreement in
 * `policies/` and a DPV consent record in `consents/`, and the ACL documents are recomputed from
 * every agreement on record. The mortgage module is written for Alex's pod only; this one takes
 * the holder as a parameter, with the same rules.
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
  permissionInits,
} from "@mortgage/data-model";
import { checkDecision } from "@mortgage/demo-kit/decision";
import { wasDeclined } from "@mortgage/demo-kit/declined";
import type { HolderId } from "@mortgage/demo-kit/holders";
import type { OrgSlug } from "@mortgage/demo-kit/registry";
import { DataFactory } from "n3";
import { ACL, type AclRule } from "../mortgage/acl.js";
import { locked } from "../mortgage/grant-lock.js";
import {
  aclSync,
  endGrantInOrder,
  managedAgents,
  membersOf,
  readAcl,
  writeAclDocument,
} from "../mortgage/grants.js";
import {
  at,
  dateOf,
  PodRequestError,
  podUrl,
  postResource,
  putResource,
  readDataset,
  remove,
  statusOf,
  type World,
  webid,
} from "../mortgage/world.js";
import { HOLDER, PATHS } from "./facts.js";

export const KYB_GRANT_CODES = ["K1", "K2"] as const;
export type KybGrantCode = (typeof KYB_GRANT_CODES)[number];
export type KybBank = "bank" | "business-lender";

export interface KybGrantSpec {
  readonly code: KybGrantCode;
  readonly to: KybBank;
  readonly name: string;
  readonly description: string;
  /** The purpose in the holder's words (the Lens shows it). */
  readonly purposeText: string;
  readonly purpose: string;
  readonly validDays: number;
  readonly untilLabel: string;
  /** Why the bank needs the records themselves, as the request says it. */
  readonly why: string;
  /** What happens when the term is up. */
  readonly renewal: string;
  readonly paths: readonly string[];
  readonly modes: readonly AccessModeName[];
}

/** The register credentials each bank reads. */
export const SHARED_CREDENTIALS = [PATHS.identity, PATHS.officers, PATHS.ownership] as const;

export const KYB_GRANTS: Readonly<Record<KybGrantCode, KybGrantSpec>> = Object.freeze({
  K1: {
    code: "K1",
    description:
      "Alder Bank asks to read Northwind's identity, officer and ownership credentials to open a business account.",
    modes: ["Read"],
    name: "Customer due diligence: business account",
    paths: SHARED_CREDENTIALS,
    purpose: DPV.IdentityVerification,
    purposeText: "Customer due diligence",
    to: "bank",
    renewal: "Alder asks you to renew once a year while the account is open.",
    untilLabel: "1 year",
    validDays: 365,
    why: "To check who the company is, who may sign for it and who owns it, before it opens an account.",
  },
  K2: {
    code: "K2",
    description:
      "Brackenridge Bank asks to read Northwind's identity, officer and ownership credentials, and to keep the signed ownership record on its credit file, to decide on a credit line.",
    modes: ["Read"],
    name: "Credit decision: business credit line",
    paths: SHARED_CREDENTIALS,
    purpose: DPV.CreditChecking,
    purposeText: "Credit decision",
    to: "business-lender",
    renewal: "If the line opens, Brackenridge asks again at each yearly review.",
    untilLabel: "90 days",
    validDays: 90,
    why: "To lend, it needs the signed ownership record itself on its credit file, not only an answer.",
  },
});

export function codeFor(bank: KybBank): KybGrantCode {
  return bank === "bank" ? "K1" : "K2";
}

export function isKybGrantCode(value: string): value is KybGrantCode {
  return (KYB_GRANT_CODES as readonly string[]).includes(value);
}

const holderUrl = (world: Pick<World, "podOrigin">, path = "", holder: HolderId = HOLDER) =>
  podUrl(world, holder, path);

export function kybPolicyUrl(world: Pick<World, "podOrigin">, code: KybGrantCode): string {
  return holderUrl(world, `policies/${code.toLowerCase()}`);
}

export type GrantState = "active" | "expired" | "revoked";

export interface KybGrantRecord {
  readonly code: string;
  readonly state: GrantState;
  readonly policy: string;
  readonly agreement: AccessAgreement;
  readonly since: Date;
}

// --- Requests ---------------------------------------------------------------------------------

/**
 * The bank's open request in the holder's inbox. After an interruption the wallet closes any
 * partial access and offers a fresh request, as it does after a withdrawal.
 */
export async function pendingRequest(
  world: World,
  code: KybGrantCode,
): Promise<string | undefined> {
  const holder = world.fetchAs(HOLDER);
  const inbox = holderUrl(world, PATHS.inbox);
  if ((await statusOf(holder, inbox)) !== 200) return undefined;
  // A request an agreement on record names as its source has been answered.
  const records = await kybGrantRecords(world);
  const answered = new Set(records.map((record) => record.agreement.sourceIri));
  for (const url of await membersOf(holder, inbox)) {
    if (!url.split("/").pop()?.startsWith(`request-${code.toLowerCase()}`)) continue;
    if (answered.has(url)) continue;
    const request = new AccessRequest(url, await readDataset(holder, url), DataFactory);
    if (request.grantCode === code) return url;
  }
  return undefined;
}

/**
 * The bank asks: it appends an ODRL request to the holder's inbox (any signed-in agent may add
 * to it; only the holder may read it). Returns the request's URL.
 */
export async function requestKybAccess(
  world: World,
  code: KybGrantCode,
  time = "09:00",
): Promise<string> {
  const spec = KYB_GRANTS[code];
  return postResource(
    world.fetchAs(spec.to),
    holderUrl(world, PATHS.inbox),
    `request-${code.toLowerCase()}`,
    (iri) =>
      buildAccessRequest({
        assignee: webid(world, spec.to),
        assigner: webid(world, HOLDER),
        description: spec.description,
        grantCode: code,
        iri,
        issued: at(world, time),
        name: spec.name,
        permissions: [
          {
            assignee: webid(world, spec.to),
            end: { until: dateOf(world, world.day + spec.validDays) },
            modes: spec.modes,
            purpose: spec.purpose,
            targets: spec.paths.map((path) => holderUrl(world, path)),
          },
        ],
      }),
  );
}

// --- The grants on record -------------------------------------------------------------------

/** Every grant on record in the holder's pod, with the state its latest consent record gives it. */
export async function kybGrantRecords(world: World): Promise<KybGrantRecord[]> {
  const holder = world.fetchAs(HOLDER);
  const latest = new Map<string, ConsentReceipt>();
  const consents = holderUrl(world, "consents/");
  const policies = holderUrl(world, "policies/");
  if ((await statusOf(holder, policies)) !== 200) return [];
  if ((await statusOf(holder, consents)) === 200) {
    for (const url of await membersOf(holder, consents)) {
      const receipt = new ConsentReceipt(url, await readDataset(holder, url), DataFactory);
      const policy = receipt.policyIri;
      if (policy === undefined) continue;
      const current = latest.get(policy);
      if (current === undefined || current.issued.getTime() < receipt.issued.getTime()) {
        latest.set(policy, receipt);
      }
    }
  }
  const records: KybGrantRecord[] = [];
  for (const policy of await membersOf(holder, policies)) {
    const agreement = new AccessAgreement(policy, await readDataset(holder, policy), DataFactory);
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

// --- ACL computation (the mortgage's rules, for the holder's pod) ----------------------------

interface Rule extends AclRule {
  readonly agent: string;
}

function targetsOf(records: readonly KybGrantRecord[]): string[] {
  const targets = new Set<string>();
  for (const record of records) {
    for (const permission of record.agreement.permissions) {
      for (const target of permission.targetIris) targets.add(target);
    }
  }
  return [...targets].sort();
}

function rulesFor(records: readonly KybGrantRecord[], target: string): Rule[] {
  const rules: Rule[] = [];
  for (const record of records) {
    if (record.state !== "active") continue;
    for (const permission of record.agreement.permissions) {
      if (!permission.targetIris.has(target)) continue;
      rules.push({ agent: permission.assigneeIri, inheritable: false, modes: permission.modes });
    }
  }
  return rules;
}

function fingerprint(rules: readonly Rule[]): string {
  return rules
    .map((rule) => `${rule.agent} ${[...rule.modes].sort().join(",")}`)
    .sort()
    .join("\n");
}

/**
 * Bring the holder's ACL documents in line with the grants on record. Only documents whose rules
 * change are written. Every KYB target is a single resource, so no rule is inherited.
 */
async function syncAcls(
  world: World,
  before: readonly KybGrantRecord[],
  after: readonly KybGrantRecord[],
  /** The grants on record now, as `after` would be: read again when a write must be recomputed. */
  reload: () => Promise<readonly KybGrantRecord[]> = () => kybGrantRecords(world),
): Promise<string[]> {
  const holder = world.fetchAs(HOLDER);
  const had = targetsOf(before);
  const sync = aclSync(
    holder,
    holderUrl(world),
    webid(world, HOLDER),
    managedAgents(before, after),
  );
  let current = after;
  const refresh = (target: string) => async () => {
    current = await reload();
    return rulesFor(current, target);
  };
  const written: string[] = [];
  for (const target of targetsOf(after)) {
    if (target.endsWith("/")) throw new Error(`a KYB grant never covers a container: ${target}`);
    const rules = rulesFor(current, target);
    if (had.includes(target) && fingerprint(rulesFor(before, target)) === fingerprint(rules)) {
      continue;
    }
    await writeAclDocument(sync, target, rules, refresh(target));
    written.push(`${target}.acl`);
  }
  return written;
}

async function writeConsent(
  world: World,
  record: { agreement: AccessAgreement; policy: string; code: string; since?: Date },
  status: string,
  suffix: string,
  time: string,
): Promise<string> {
  const asked = at(world, time);
  const issued =
    record.since !== undefined && asked.getTime() <= record.since.getTime()
      ? new Date(record.since.getTime() + 60_000)
      : asked;
  const targets = [
    ...new Set(record.agreement.permissions.flatMap((permission) => [...permission.targetIris])),
  ].sort();
  const [first, ...rest] = targets;
  if (first === undefined) throw new Error(`${record.code} names no resource`);
  return putResource(
    world.fetchAs(HOLDER),
    buildConsentReceipt({
      consentStatus: status,
      dataController: record.agreement.assigneeIri,
      dataSubject: webid(world, HOLDER),
      iri: holderUrl(world, `consents/${record.code.toLowerCase()}-${suffix}`),
      issued,
      moreTargets: rest,
      policy: record.policy,
      purpose: record.agreement.permissions[0]?.purposeIri ?? DPV.ServiceProvision,
      target: first,
    }),
  );
}

export interface KybApproval {
  readonly code: KybGrantCode;
  readonly policy: string;
  readonly consent: string;
  readonly acls: readonly string[];
}

/**
 * The holder approves a request in the wallet: agreement, consent record and ACL change together.
 * The agreement repeats the request's permissions exactly. A request may name only the register
 * credentials of its grant: anything else (a container, an ACL, another drawer) is refused.
 */
export const approveKybRequest = locked(async function approveKybRequest(
  world: World,
  requestUrl: string,
  time: string = "09:05",
  confirm?: () => void,
): Promise<KybApproval> {
  const holder = world.fetchAs(HOLDER);
  const request = new AccessRequest(requestUrl, await readDataset(holder, requestUrl), DataFactory);
  const code = request.grantCode;
  if (!isKybGrantCode(code)) throw new Error(`${code} is not a KYB grant`);
  const check = confirm ?? checkDecision([code]);
  check();
  if (request.assignerIri !== webid(world, HOLDER)) {
    throw new Error(`request ${requestUrl} is not addressed to Northwind`);
  }
  const spec = KYB_GRANTS[code];
  const allowed = new Set(spec.paths.map((path) => holderUrl(world, path)));
  for (const permission of request.permissions) {
    if (permission.assigneeIri !== webid(world, spec.to)) {
      throw new Error(`${code} may only be granted to ${spec.to}`);
    }
    if (permission.modes.some((mode) => mode !== "Read")) {
      throw new Error(`${code} grants reading only`);
    }
    for (const target of permission.targetIris) {
      if (!allowed.has(target)) throw new Error(`the wallet never grants access to ${target}`);
    }
  }
  const policy = kybPolicyUrl(world, code);
  const before = await reviewKybGrants(world);
  if (before.some((record) => record.policy === policy && record.state === "active")) {
    return {
      acls: [],
      code,
      consent: holderUrl(world, `consents/${code.toLowerCase()}-given`),
      policy,
    };
  }
  await putResource(
    holder,
    buildAccessAgreement({
      assignee: request.assigneeIri,
      assigner: request.assignerIri,
      description: request.description,
      grantCode: code,
      iri: policy,
      issued: at(world, time),
      name: request.name,
      permissions: permissionInits(request),
      source: requestUrl,
    }),
  );
  const agreement = new AccessAgreement(policy, await readDataset(holder, policy), DataFactory);
  // Dated after the grant's last record, or a grant ended earlier today would still read as ended.
  const last = before.find((record) => record.policy === policy)?.since;
  check();
  const consent = await writeConsent(
    world,
    { agreement, code, policy, ...(last === undefined ? {} : { since: last }) },
    DPV.ConsentGiven,
    "given",
    time,
  );
  const after = await kybGrantRecords(world);
  check();
  const acls = await syncAcls(world, before, after);
  check();
  return { acls, code, consent, policy };
});

/** The holder says no: the request leaves the inbox and nothing is shared. */
export const declineKybRequest = locked(async function declineKybRequest(
  world: World,
  code: KybGrantCode,
): Promise<void> {
  await reviewKybGrants(world);
  const request = await pendingRequest(world, code);
  if (request !== undefined) await remove(world.fetchAs(HOLDER), request);
});

/**
 * The last document written during an approval is also the last one removed on withdrawal.
 * Check all three once the writer has finished. Either kind of interruption needs a new yes.
 * Other Northwind grants belong to the equipment loan and are left as recorded.
 */
export const reviewKybGrants = locked(async function reviewKybGrants(world: World) {
  const records = await kybGrantRecords(world);
  const active = records.filter(({ code, state }) => isKybGrantCode(code) && state === "active");
  if (!active.length) return records;
  const holder = world.fetchAs(HOLDER);
  const close = new Set<string>();
  for (const path of SHARED_CREDENTIALS) {
    const target = holderUrl(world, path);
    const rules = await readAcl(holder, `${target}.acl`).catch((error: unknown) => {
      if (error instanceof PodRequestError && error.status === 404) return [];
      throw error;
    });
    for (const { agreement, code, policy } of active) {
      if (
        wasDeclined(code) ||
        !rules.some(
          (rule) =>
            rule.accessTo === target &&
            rule.agent.has(agreement.assigneeIri) &&
            rule.mode.has(`${ACL}Read`),
        )
      ) {
        close.add(policy);
      }
    }
  }
  if (!close.size) return records;
  // Close the incomplete permissions together so repairing one cannot restore another.
  const end = (rows: readonly KybGrantRecord[]) =>
    rows.map((record) =>
      close.has(record.policy) ? { ...record, state: "revoked" as const } : record,
    );
  await syncAcls(world, records, end(records), async () => end(await kybGrantRecords(world)));
  for (const record of active) {
    if (close.has(record.policy))
      await writeConsent(world, record, DPV.ConsentWithdrawn, "withdrawn", "16:00");
  }
  return kybGrantRecords(world);
});

export async function kybGrantInForce(world: World, code: KybGrantCode): Promise<boolean> {
  return (await reviewKybGrants(world)).some(
    (each) => each.code === code && each.state === "active",
  );
}

/** The holder withdraws a grant: a "withdrawn" consent record and the ACL change. */
export const withdrawKybGrant = locked(async function withdrawKybGrant(
  world: World,
  code: KybGrantCode,
  time: string = "16:00",
): Promise<string[]> {
  const before = await kybGrantRecords(world);
  const record = before.find((candidate) => candidate.code === code);
  if (record === undefined || record.state !== "active") {
    throw new Error(`${code} is not an active grant`);
  }
  return endGrantInOrder(
    before,
    record,
    "revoked",
    (from, to, reload) => syncAcls(world, from, to, reload),
    () => writeConsent(world, record, DPV.ConsentWithdrawn, "withdrawn", time),
    () => kybGrantRecords(world),
  );
});

/**
 * Northwind's wallet ends each bank's grant once its last day has passed: access rules first, then
 * an "expired" consent record (Web Access Control has no expiry of its own). Returns the codes
 * that ended.
 */
export const expireKybGrants = locked(async function expireKybGrants(
  world: World,
  time: string = "00:05",
): Promise<KybGrantCode[]> {
  const now = at(world, time).getTime();
  const ended: KybGrantCode[] = [];
  for (const code of KYB_GRANT_CODES) {
    // Read again each time: the last ending changed the rules the next is computed from.
    const before = await kybGrantRecords(world);
    const record = before.find((candidate) => candidate.policy === kybPolicyUrl(world, code));
    if (record === undefined || record.state !== "active") continue;
    const due = record.agreement.permissions.some(
      ({ end }) => end !== undefined && "until" in end && end.until.getTime() <= now,
    );
    if (!due) continue;
    await endGrantInOrder(
      before,
      record,
      "expired",
      (from, to, reload) => syncAcls(world, from, to, reload),
      () => writeConsent(world, record, DPV.ConsentExpired, "expired", time),
      () => kybGrantRecords(world),
    );
    ended.push(code);
  }
  return ended;
});

/** The organisation a grant goes to. */
export function grantee(code: KybGrantCode): OrgSlug {
  return KYB_GRANTS[code].to;
}

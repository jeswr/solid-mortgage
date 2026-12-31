// AUTHORED-BY Claude Opus 5.5
/**
 * Maya's grants (flows.md section 4), written exactly as the mortgage writes Alex's
 * (`../mortgage/grants.ts`): an ODRL agreement in `policies/`, a DPV consent record in
 * `consents/`, and the WAC documents recomputed from every agreement whose latest consent record
 * says "given". The rule computation is the mortgage's, for Maya's pod instead of Alex's: the
 * mortgage module names Alex throughout, so its pod-relative parts are restated here over the
 * same `acl.ts` writer and the same `@solid/object` readers.
 *
 * - S1 to S4: the four issuer slots (identity, income, cash flow, credit summary). Each issuer
 *   gets Append on `credentials/` and Write on the exact resources it issues, and reads nothing.
 * - A1: Alder Bank decides on the credit score. Quillon may read the one
 *   authorisation record; Alder may deliver its decision into `loans/alder/`.
 * - L1: Finchly decides. For 30 days it reads identity, income and cash flow, and Quillon may read
 *   the credit-check authorisation. Nothing after the decision needs them.
 * - L3: Finchly looks after the loan. For 12 months from acceptance it keeps the loan documents in
 *   `loans/finchly/` and writes the repayment history credential. It reads no record about Maya
 *   that someone else signed.
 * - L2: Swiftline reads `banking/payout-instruction` once. WAC cannot say "once", so the wallet
 *   also marks the rule one-time with the demo runtime, which closes it after the first read.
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
  type PermissionInit,
  permissionInits,
} from "@mortgage/data-model";
import { wasDeclined } from "@mortgage/demo-kit/declined";
import type { PodOwner } from "@mortgage/demo-kit/registry";
import { DataFactory } from "n3";
import type { AclRule } from "../mortgage/acl.js";
import { locked, withGrantLock } from "../mortgage/grant-lock.js";
import {
  aclSync,
  endedState,
  endGrantInOrder,
  managedAgents,
  membersOf,
  notYetInForce,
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
  statusOf,
  type World,
  webid,
} from "../mortgage/world.js";
import { DELIVERY_DAYS, MAYA } from "./facts.js";

export const LENDING_GRANT_CODES = ["S1", "S2", "S3", "S4", "A1", "L1", "L3", "L2"] as const;
export type LendingGrantCode = (typeof LENDING_GRANT_CODES)[number];
/** The two permissions Maya gives Finchly: to decide, and to look after the loan. */
export type FinchlyGrant = "L1" | "L3";

export interface LendingPermissionSpec {
  /** Who may act. Omitted: the grant's main recipient. */
  readonly to?: PodOwner;
  /** Paths in Maya's pod. A trailing slash is a container and covers what is in it. */
  readonly paths: readonly string[];
  readonly modes: readonly AccessModeName[];
}

export interface LendingGrantSpec {
  readonly code: LendingGrantCode;
  readonly to: PodOwner;
  readonly name: string;
  readonly description: string;
  readonly purpose: string;
  /** Days after approval until the grant ends. */
  readonly days: number;
  readonly endLabel: string;
  readonly permissions: readonly LendingPermissionSpec[];
  /** The grant closes after the recipient's first read. */
  readonly oneTime?: true;
}

export const CREDENTIAL_PATHS = Object.freeze({
  cashFlow: "credentials/cash-flow",
  cashFlowAnchor: "credentials/cash-flow-score-anchor",
  creditSummary: "credentials/credit-summary",
  identity: "credentials/identity",
  income: "credentials/employment-income",
  incomeAnchor: "credentials/employment-income-anchor",
  repayment: "credentials/repayment-history",
  returnedPaymentsAnchor: "credentials/returned-payments-anchor",
});

export const DOCUMENT_PATHS = Object.freeze({
  adverseAction: "loans/alder/adverse-action",
  disclosure: "loans/finchly/disclosure",
  payoutInstruction: "banking/payout-instruction",
});

export const AUTHORISATIONS = Object.freeze({
  A1: "consents/a1-credit-report-authorisation",
  L1: "consents/l1-credit-report-authorisation",
});

const slot = (
  code: LendingGrantCode,
  to: PodOwner,
  name: string,
  description: string,
  paths: readonly string[],
): LendingGrantSpec => ({
  code,
  days: DELIVERY_DAYS,
  description,
  endLabel: `Ends after ${DELIVERY_DAYS} days`,
  name,
  permissions: [
    { modes: ["Append"], paths: ["credentials/"] },
    { modes: ["Write"], paths },
  ],
  purpose: DPV.ServiceProvision,
  to,
});

/** How long Finchly may read what it decides on. */
const DECISION_DAYS = 30;

export const LENDING_GRANTS: Readonly<Record<LendingGrantCode, LendingGrantSpec>> = Object.freeze({
  A1: {
    code: "A1",
    days: 30,
    description: "Deliver Alder's loan decision, and let Quillon answer Alder's credit check",
    endLabel: "Ends when Alder declines, or after 30 days",
    name: "Personal loan application",
    permissions: [
      { modes: ["Write"], paths: ["loans/alder/"] },
      { modes: ["Read"], paths: [AUTHORISATIONS.A1], to: "bureau" },
    ],
    purpose: DPV.ServiceProvision,
    to: "bank",
  },
  L1: {
    code: "L1",
    days: DECISION_DAYS,
    description:
      "Decide on a $2,000 loan: read identity, income and bank summary, and let Quillon answer a credit check",
    endLabel: "Ends after 30 days",
    name: "Loan application",
    permissions: [
      {
        modes: ["Read"],
        paths: [CREDENTIAL_PATHS.identity, CREDENTIAL_PATHS.income, CREDENTIAL_PATHS.cashFlow],
      },
      { modes: ["Read"], paths: [AUTHORISATIONS.L1], to: "bureau" },
    ],
    purpose: DPV.ServiceProvision,
    to: "fintech-lender",
  },
  L3: {
    code: "L3",
    days: 365,
    description: "Look after the loan: keep its papers in your vault and add your repayment record",
    endLabel: "Ends after 12 months, or when you withdraw it",
    name: "Loan servicing",
    permissions: [
      { modes: ["Read", "Write"], paths: ["loans/finchly/"] },
      { modes: ["Append"], paths: ["credentials/"] },
      { modes: ["Write"], paths: [CREDENTIAL_PATHS.repayment] },
    ],
    purpose: DPV.ServiceProvision,
    to: "fintech-lender",
  },
  L2: {
    code: "L2",
    days: 1,
    description:
      "Read the payout instruction once on the day of approval to send loan FL-2048 to my debit card",
    endLabel: "Closes after one use",
    name: "Payout",
    oneTime: true,
    permissions: [{ modes: ["Read"], paths: [DOCUMENT_PATHS.payoutInstruction] }],
    purpose: DPV.ServiceProvision,
    to: "payout",
  },
  S1: slot("S1", "idv", "Deliver identity credential", "Add one identity record; read nothing", [
    CREDENTIAL_PATHS.identity,
  ]),
  S2: slot(
    "S2",
    "payroll",
    "Deliver employment verification",
    "Add my pay statement and one signed value for the income check. No read access",
    [CREDENTIAL_PATHS.income, CREDENTIAL_PATHS.incomeAnchor],
  ),
  S3: slot(
    "S3",
    "bank",
    "Deliver cash-flow summary",
    "Add my checking account summary and two signed values for the bank checks. No read access",
    [
      CREDENTIAL_PATHS.cashFlow,
      CREDENTIAL_PATHS.cashFlowAnchor,
      CREDENTIAL_PATHS.returnedPaymentsAnchor,
    ],
  ),
  S4: slot(
    "S4",
    "bureau",
    "Deliver credit summary",
    "Add one signed summary of the credit file; read nothing",
    [CREDENTIAL_PATHS.creditSummary],
  ),
});

export function isLendingGrantCode(value: string): value is LendingGrantCode {
  return (LENDING_GRANT_CODES as readonly string[]).includes(value);
}

/** Paths no request may ever name: the pod root and the drawers that hold the grants. */
const NEVER_GRANTED = ["", "policies/", "inbox/"];

export type GrantState = "active" | "expired" | "revoked";

export interface LendingGrantRecord {
  readonly code: string;
  readonly state: GrantState;
  readonly policy: string;
  readonly agreement: AccessAgreement;
  readonly since: Date;
}

const slugOf = (code: string) => code.toLowerCase();
export const mayaUrl = (world: Pick<World, "podOrigin">, path = "") => podUrl(world, MAYA, path);
const maya = (world: World) => world.fetchAs(MAYA);

export function lendingPolicyUrl(world: Pick<World, "podOrigin">, code: LendingGrantCode): string {
  return mayaUrl(world, `policies/${slugOf(code)}`);
}

export function permissionsOf(world: World, code: LendingGrantCode): PermissionInit[] {
  const spec = LENDING_GRANTS[code];
  const end = { until: dateOf(world, world.day + spec.days) };
  return spec.permissions.map((permission) => ({
    assignee: webid(world, permission.to ?? spec.to),
    end,
    modes: permission.modes,
    purpose: spec.purpose,
    targets: permission.paths.map((path) => mayaUrl(world, path)),
  }));
}

/**
 * The organisation asks: an ODRL request appended to Maya's inbox (any signed-in agent may append,
 * only Maya may read). Returns the request's URL.
 */
export function requestLendingAccess(
  world: World,
  code: LendingGrantCode,
  time: string,
): Promise<string> {
  const spec = LENDING_GRANTS[code];
  return postResource(
    world.fetchAs(spec.to),
    mayaUrl(world, "inbox/"),
    `request-${slugOf(code)}`,
    (iri) =>
      buildAccessRequest({
        assignee: webid(world, spec.to),
        assigner: webid(world, MAYA),
        description: spec.description,
        grantCode: code,
        iri,
        issued: at(world, time),
        name: spec.name,
        permissions: permissionsOf(world, code),
      }),
  );
}

/** The consent records; none when the vault has no such drawer yet (no lending page has run). */
async function consentRecords(world: World): Promise<string[]> {
  try {
    return await membersOf(maya(world), mayaUrl(world, "consents/"));
  } catch (error) {
    if (error instanceof PodRequestError && error.status === 404) return [];
    throw error;
  }
}

/** Every grant on record in Maya's pod, with the state its latest consent record gives it. */
export async function lendingGrantRecords(world: World): Promise<LendingGrantRecord[]> {
  const fetcher = maya(world);
  const latest = new Map<string, ConsentReceipt>();
  const receipts = await Promise.all(
    (await consentRecords(world)).map(
      async (url) => new ConsentReceipt(url, await readDataset(fetcher, url), DataFactory),
    ),
  );
  for (const receipt of receipts) {
    const policy = receipt.policyIri;
    // A credit-check authorisation is an audit record of its own, not a grant's state.
    if (policy === undefined || receipt.purposeIri === DPV.CreditChecking) continue;
    const current = latest.get(policy);
    if (current === undefined || current.issued.getTime() < receipt.issued.getTime()) {
      latest.set(policy, receipt);
    }
  }
  const records: LendingGrantRecord[] = [];
  if (latest.size === 0) return records;
  const agreements = await Promise.all(
    (await membersOf(fetcher, mayaUrl(world, "policies/")))
      .filter((policy) => latest.has(policy))
      .map(
        async (policy) =>
          [
            policy,
            new AccessAgreement(policy, await readDataset(fetcher, policy), DataFactory),
          ] as const,
      ),
  );
  for (const [policy, agreement] of agreements) {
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

// --- ACL computation (the mortgage's rules, for Maya's pod) ------------------------------------

interface Rule extends AclRule {
  readonly agent: string;
}

const isContainer = (target: string) => target.endsWith("/");

function targetsOf(records: readonly LendingGrantRecord[]): string[] {
  const targets = new Set<string>();
  for (const record of records) {
    for (const permission of record.agreement.permissions) {
      for (const target of permission.targetIris) targets.add(target);
    }
  }
  return [...targets].sort();
}

/**
 * Is this a one-time grant (L2)? Its rule exists only from Maya's approval until the agent's first
 * read, when the runtime closes it; the grant records still say "active" until the wallet writes
 * the "used" consent record. So no recompute may put the rule back: it is computed only for the
 * approval that opens it (or the withdrawal that closes it unused), named in `fresh`.
 */
const isOneTime = (record: LendingGrantRecord) =>
  isLendingGrantCode(record.code) && LENDING_GRANTS[record.code].oneTime === true;

function directRules(
  records: readonly LendingGrantRecord[],
  target: string,
  fresh: ReadonlySet<string>,
): Rule[] {
  const rules: Rule[] = [];
  for (const record of records) {
    if (record.state !== "active") continue;
    if (isOneTime(record) && !fresh.has(record.policy)) continue;
    for (const permission of record.agreement.permissions) {
      if (!permission.targetIris.has(target)) continue;
      const modes = permission.modes;
      rules.push({
        agent: permission.assigneeIri,
        // Append on a container lets an agent add a member; it says nothing about the members.
        inheritable: isContainer(target) && (modes.includes("Read") || modes.includes("Write")),
        modes,
      });
    }
  }
  return rules;
}

/** The nearest ACL document replaces the ones above it, so inheritable rules are repeated. */
function rulesFor(
  records: readonly LendingGrantRecord[],
  targets: readonly string[],
  target: string,
  fresh: ReadonlySet<string>,
): Rule[] {
  const ancestor = targets
    .filter((other) => other !== target && isContainer(other) && target.startsWith(other))
    .sort((a, b) => b.length - a.length)[0];
  const inherited =
    ancestor === undefined
      ? []
      : rulesFor(records, targets, ancestor, fresh).filter((rule) => rule.inheritable);
  return [...inherited, ...directRules(records, target, fresh)];
}

function fingerprint(rules: readonly Rule[]): string {
  return rules
    .map((rule) => `${rule.agent} ${[...rule.modes].sort().join(",")} ${rule.inheritable}`)
    .sort()
    .join("\n");
}

/**
 * Rewrite only the ACL documents whose rules differ between `before` and `after`. A one-time
 * grant's rule counts only when its policy is in `fresh` (see {@link isOneTime}).
 */
export async function syncLendingAcls(
  world: World,
  before: readonly LendingGrantRecord[],
  after: readonly LendingGrantRecord[],
  fresh: readonly string[] = [],
  /** The grants on record now, as `after` would be: read again when a write must be recomputed. */
  reload: () => Promise<readonly LendingGrantRecord[]> = () => lendingGrantRecords(world),
): Promise<string[]> {
  const opened = new Set(fresh);
  const beforeTargets = targetsOf(before);
  const afterTargets = targetsOf(after);
  const sync = aclSync(
    maya(world),
    mayaUrl(world),
    webid(world, MAYA),
    managedAgents(before, after),
  );
  let current = after;
  const refresh = (target: string) => async () => {
    current = await reload();
    return rulesFor(current, targetsOf(current), target, opened);
  };
  const written: string[] = [];
  for (const target of afterTargets) {
    const rules = rulesFor(current, targetsOf(current), target, opened);
    const had = beforeTargets.includes(target);
    if (
      had &&
      fingerprint(rulesFor(before, beforeTargets, target, opened)) === fingerprint(rules)
    ) {
      continue;
    }
    await writeAclDocument(sync, target, rules, refresh(target));
    written.push(`${target}.acl`);
  }
  return written;
}

// --- The wallet's actions ----------------------------------------------------------------------

function assertGrantable(world: World, request: AccessRequest): void {
  const root = mayaUrl(world);
  for (const permission of request.permissions) {
    for (const target of permission.targetIris) {
      const path = target.startsWith(root) ? target.slice(root.length) : undefined;
      if (path === undefined || NEVER_GRANTED.includes(path) || path.endsWith(".acl")) {
        throw new Error(`the wallet never grants access to ${target}`);
      }
    }
  }
}

async function writeConsent(
  world: World,
  record: { agreement: AccessAgreement; policy: string; code: string; since?: Date },
  status: string,
  suffix: string,
  time: string,
): Promise<string> {
  // A grant's state is its latest consent record, so a new record is always later than the last.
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
    maya(world),
    buildConsentReceipt({
      consentStatus: status,
      dataController: record.agreement.assigneeIri,
      dataSubject: webid(world, MAYA),
      iri: mayaUrl(world, `consents/${slugOf(record.code)}-${suffix}`),
      issued,
      moreTargets: rest,
      policy: record.policy,
      purpose: record.agreement.permissions[0]?.purposeIri ?? DPV.ServiceProvision,
      target: first,
    }),
  );
}

/** Maya's credit-check authorisation for one lender: a consent record Quillon may read. */
async function writeAuthorisation(
  world: World,
  code: "A1" | "L1",
  lender: PodOwner,
  time: string,
): Promise<string> {
  return putResource(
    maya(world),
    buildConsentReceipt({
      consentStatus: DPV.ConsentGiven,
      dataController: webid(world, lender),
      dataSubject: webid(world, MAYA),
      iri: mayaUrl(world, AUTHORISATIONS[code]),
      issued: at(world, time),
      policy: lendingPolicyUrl(world, code),
      purpose: DPV.CreditChecking,
      target: webid(world, "bureau"),
    }),
  );
}

export interface LendingApproval {
  readonly code: string;
  readonly policy: string;
  readonly consent: string;
  readonly acls: readonly string[];
}

/** The demo runtime's one-time grant service (no pod can be called `.runtime`). */
export function oneTimeServiceUrl(world: Pick<World, "podOrigin">): string {
  return new URL("/pods/.runtime/one-time-grants", world.podOrigin).href;
}

/**
 * Maya approves a request in her wallet: agreement, consent record and ACL change together. The
 * agreement repeats the request's permissions exactly. A credit-check authorisation is written
 * before the ACL change for A1 and L1; a one-time grant is marked one-time before the ACL change
 * opens it, so there is no moment at which it could be read twice.
 */
export const approveLendingRequest = locked(async function approveLendingRequest(
  world: World,
  requestUrl: string,
  time: string,
  confirm?: () => void,
): Promise<LendingApproval> {
  const fetcher = maya(world);
  const request = new AccessRequest(
    requestUrl,
    await readDataset(fetcher, requestUrl),
    DataFactory,
  );
  if (request.assignerIri !== webid(world, MAYA)) {
    throw new Error(`request ${requestUrl} is not addressed to Maya`);
  }
  assertGrantable(world, request);
  const code = request.grantCode;
  if (!isLendingGrantCode(code)) throw new Error(`${code} is not a grant this wallet knows`);
  const spec = LENDING_GRANTS[code];
  if (request.assigneeIri !== webid(world, spec.to)) {
    throw new Error(`${code} was asked for by someone other than ${spec.to}`);
  }
  const policy = lendingPolicyUrl(world, code);
  const before = await lendingGrantRecords(world);
  confirm?.();
  if (before.some((record) => record.policy === policy && record.state === "active")) {
    // Approved before, but what followed the consent record may not have finished: write the
    // credit-check authorisation and the ACL documents again. A one-time grant is not reopened
    // once it has been read; one still registered for its read never was open.
    if (code === "A1" || code === "L1") await writeAuthorisation(world, code, spec.to, time);
    const given = before.find((record) => record.policy === policy);
    const unread =
      spec.oneTime === true && given !== undefined && (await readPending(world, given));
    const acls = await syncLendingAcls(
      world,
      notYetInForce(before, [policy]),
      before,
      unread ? [policy] : [],
    );
    return { acls, code, consent: mayaUrl(world, `consents/${slugOf(code)}-given`), policy };
  }
  // Registered before anything is on record: a one-time grant on record that is not registered any
  // more has been read.
  if (spec.oneTime) {
    for (const permission of request.permissions) {
      for (const resource of permission.targetIris) {
        const response = await fetcher(oneTimeServiceUrl(world), {
          body: JSON.stringify({ agent: permission.assigneeIri, resource }),
          headers: { "content-type": "application/json" },
          method: "POST",
        });
        if (!response.ok) {
          throw new PodRequestError("POST", oneTimeServiceUrl(world), response.status);
        }
      }
    }
  }
  await putResource(
    fetcher,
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
  const agreement = new AccessAgreement(policy, await readDataset(fetcher, policy), DataFactory);
  // Dated after the grant's last record, or a grant ended earlier today would still read as ended.
  const last = before.find((record) => record.policy === policy)?.since;
  confirm?.();
  const consent = await writeConsent(
    world,
    { agreement, code, policy, ...(last === undefined ? {} : { since: last }) },
    DPV.ConsentGiven,
    "given",
    time,
  );
  if (code === "A1" || code === "L1") await writeAuthorisation(world, code, spec.to, time);
  const after = await lendingGrantRecords(world);
  confirm?.();
  // Only this approval opens a one-time grant's rule; no later recompute does.
  return { acls: await syncLendingAcls(world, before, after, [policy]), code, consent, policy };
});

/** Is Swiftline's one read still registered with the pod runtime? Its read takes this away. */
async function readPending(world: World, record: LendingGrantRecord): Promise<boolean> {
  const response = await maya(world)(oneTimeServiceUrl(world));
  if (!response.ok) throw new PodRequestError("GET", oneTimeServiceUrl(world), response.status);
  const { grants } = (await response.json()) as { grants: { agent: string; path: string }[] };
  return [...record.agreement.permissions].some((permission) =>
    grants.some(
      ({ agent, path }) =>
        agent === permission.assigneeIri &&
        permission.targetIris.has(mayaUrl(world, path.slice(1))),
    ),
  );
}

/** Do Maya's access rules say what her grants on record do, for every resource `record` names? */
async function rulesWritten(
  world: World,
  records: readonly LendingGrantRecord[],
  record: LendingGrantRecord,
): Promise<boolean> {
  const targets = targetsOf(records);
  for (const target of targetsOf([record])) {
    if ((await statusOf(maya(world), `${target}.acl`)) !== 200) return false;
    const agents = (await readAcl(maya(world), `${target}.acl`)).flatMap((rule) => [...rule.agent]);
    const count = (all: readonly string[], agent: string) =>
      all.filter((each) => each === agent).length;
    const wanted = rulesFor(records, targets, target, new Set([record.policy]));
    const named = wanted.map((rule) => rule.agent);
    if (named.some((agent) => count(agents, agent) < count(named, agent))) return false;
  }
  return true;
}

/** Is `code` active, with its access rules written? */
export async function isInForce(world: World, code: LendingGrantCode): Promise<boolean> {
  const records = await lendingGrantRecords(world);
  const record = records.find((each) => each.code === code && each.state === "active");
  return record !== undefined && rulesWritten(world, records, record);
}

/**
 * What a one-time grant on record as active has come to: `open` for its read, `used`, or
 * `unopened` (its approval broke off before the access rule was written, so nobody has read).
 */
export async function oneTimeState(
  world: World,
  code: LendingGrantCode,
): Promise<"none" | "open" | "used" | "unopened"> {
  const records = await lendingGrantRecords(world);
  const record = records.find((each) => each.code === code && each.state === "active");
  if (record === undefined) return "none";
  if (await rulesWritten(world, records, record)) return "open";
  return (await readPending(world, record)) ? "unopened" : "used";
}

/**
 * The organisation asks and Maya approves, in one step (the issuer pages and the lenders). What a
 * closed page left of an earlier try is finished: a request that waits is not sent again, and an
 * approval on record gets its access rules.
 */
export async function askAndApprove(
  world: World,
  code: LendingGrantCode,
  times: readonly [string, string],
  confirm?: () => void,
): Promise<LendingApproval | undefined> {
  // Under the lock: an approval that is still running has not broken off.
  const { active, broken } = await withGrantLock(world, async (held) => {
    const records = await lendingGrantRecords(held);
    const record = records.find((each) => each.code === code && each.state === "active");
    if (record === undefined || (await rulesWritten(held, records, record)))
      return { active: record, broken: false };
    return {
      active: record,
      broken: LENDING_GRANTS[code].oneTime !== true || (await readPending(held, record)),
    };
  });
  if (active !== undefined && !broken) return undefined;
  const request =
    active?.agreement.sourceIri ??
    (await waitingRequest(world, code)) ??
    (await requestLendingAccess(world, code, times[0]));
  return approveLendingRequest(world, request, times[1], confirm);
}

/** A request for `code` in Maya's inbox that no consent record has answered. */
async function waitingRequest(world: World, code: LendingGrantCode): Promise<string | undefined> {
  const requests = (await membersOf(maya(world), mayaUrl(world, "inbox/"))).filter((url) =>
    url
      .split("/")
      .at(-1)
      ?.startsWith(`request-${slugOf(code)}`),
  );
  if (requests.length === 0) return undefined;
  // Once a grant has been given and ended, only a request that no agreement names can be new; the
  // earlier ones are not told apart, so a new one is sent.
  const answered = (await lendingGrantRecords(world)).some((record) => record.code === code);
  return answered ? undefined : requests.at(-1);
}

/** Is grant `code` active now? */
export async function isActive(world: World, code: LendingGrantCode): Promise<boolean> {
  return (await lendingGrantRecords(world)).some(
    (record) => record.code === code && record.state === "active",
  );
}

/**
 * A tab can stop partway through opening or closing either permission. Wait for
 * the writer, then check each grant independently. A missing rule or later refusal
 * closes just that grant. The notice follows, even if the previous page closed.
 */
export const reviewLendingGrants = locked(async function reviewLendingGrants(world: World) {
  let records = await lendingGrantRecords(world);
  for (const code of ["L1", "L3"] as const) {
    const grant = records.find((record) => record.code === code);
    if (!grant) continue;
    if (grant.state === "active") {
      if (!wasDeclined(code) && (await rulesWritten(world, [grant], grant))) continue;
      await withdrawLendingGrant(world, code, "16:00");
      records = await lendingGrantRecords(world);
    } else if (grant.state === "revoked" && !(await withdrawalDelivered(world, grant))) {
      await sendWithdrawal(world, code);
    }
  }
  return records;
});

/**
 * End an active grant: a "withdrawn" or "expired" consent record. With `syncAcl` the ACL documents
 * follow; without it the caller knows they already do (a one-time grant the runtime closed).
 */
export const endLendingGrant = locked(async function endLendingGrant(
  world: World,
  code: LendingGrantCode,
  status: string,
  suffix: string,
  time: string,
  syncAcl: boolean = true,
): Promise<string[]> {
  const before = await lendingGrantRecords(world);
  const record = before.find((candidate) => candidate.code === code);
  if (record === undefined || record.state !== "active") {
    throw new Error(`${code} is not an active grant`);
  }
  if (!syncAcl) {
    await writeConsent(world, record, status, suffix, time);
    return [];
  }
  // An unused one-time grant ended here still has its rule: name it, so the rule is removed.
  return endGrantInOrder(
    before,
    record,
    endedState(status),
    (from, to, reload) => syncLendingAcls(world, from, to, [record.policy], reload),
    () => writeConsent(world, record, status, suffix, time),
    () => lendingGrantRecords(world),
  );
});

/**
 * Was the one-time grant of `record` really used? Only the "used" consent record says so, and only
 * while it is the grant's latest record: a grant that ran out unread is "expired" too.
 */
export async function wasUsed(world: World, record: LendingGrantRecord): Promise<boolean> {
  if (record.state !== "expired") return false;
  const url = mayaUrl(world, `consents/${slugOf(record.code)}-used`);
  if ((await statusOf(maya(world), url)) !== 200) return false;
  const used = new ConsentReceipt(url, await readDataset(maya(world), url), DataFactory);
  return used.issued.getTime() === record.since.getTime();
}

/** The runtime has already closed this one read. Keep that fact even if the
 * page disappeared before Swiftline saved its receipt. */
export const recordPayoutUsed = locked(async function recordPayoutUsed(world: World) {
  if (!(await isActive(world, "L2"))) return;
  await endLendingGrant(world, "L2", DPV.ConsentExpired, "used", "14:47", false);
});

/** Alder has declined: its notice is in Maya's vault, so its permission has nothing left to do. */
async function alderDeclined(world: World): Promise<boolean> {
  return (await statusOf(maya(world), mayaUrl(world, DOCUMENT_PATHS.adverseAction))) === 200;
}

/** The day this agreement ended, if that day has come. */
function dayItEnded(world: World, record: LendingGrantRecord, now: Date): number | undefined {
  const ends = [...record.agreement.permissions].flatMap(({ end }) =>
    end !== undefined && "until" in end && end.until.getTime() <= now.getTime()
      ? [world.calendar.dayOf(end.until)]
      : [],
  );
  return ends.length === 0 ? undefined : Math.min(...ends);
}

/**
 * Maya's wallet ends every grant whose last day has passed, and Alder's once its decline notice
 * has arrived: access rules first, then an "expired"
 * consent record (Web Access Control has no expiry of its own). The record is dated the day the
 * grant ended, also when nobody opened the wallet until long after. Returns the codes that ended.
 */
export const applyLendingExpiries = locked(async function applyLendingExpiries(
  world: World,
  time: string,
): Promise<LendingGrantCode[]> {
  const ended: LendingGrantCode[] = [];
  for (const record of await lendingGrantRecords(world)) {
    const { code } = record;
    if (record.state !== "active" || !isLendingGrantCode(code)) continue;
    const day = dayItEnded(world, record, at(world, time));
    if (day === undefined && !(code === "A1" && (await alderDeclined(world)))) continue;
    if (code === "L2" && (await oneTimeState(world, code)) === "used") {
      // The instruction was accessible only on the day of approval.
      await recordPayoutUsed({ ...world, day: world.calendar.dayOf(record.since) });
    } else {
      const then = day === undefined ? world : { ...world, day };
      await endLendingGrant(then, code, DPV.ConsentExpired, "expired", time);
    }
    ended.push(code);
  }
  return ended;
});

/** The inbox slug of the wallet's withdrawal notice to an organisation. */
export const WITHDRAWAL_SLUG_PREFIX = "grant-withdrawn-";

/** Which of Finchly's grants a message in its inbox says was withdrawn (undefined: none). */
export function withdrawnGrant(path: string): FinchlyGrant | undefined {
  const name = path.split("?")[0]?.split("/").filter(Boolean).at(-1) ?? "";
  return (["L1", "L3"] as const).find((code) =>
    name.startsWith(`${WITHDRAWAL_SLUG_PREFIX}${slugOf(code)}`),
  );
}

/**
 * Maya withdraws a grant: the ACL change, the consent record once it is written, then a copy of the withdrawal in
 * the organisation's inbox, so its back office learns the access has ended.
 */
export const withdrawLendingGrant = locked(async function withdrawLendingGrant(
  world: World,
  code: LendingGrantCode,
  time: string,
): Promise<{ acls: string[]; notice: string }> {
  const acls = await endLendingGrant(world, code, DPV.ConsentWithdrawn, "withdrawn", time);
  return { acls, notice: await sendWithdrawal(world, code) };
});

/** Finchly can check its own inbox. Maya can only add to it. */
async function withdrawalDelivered(world: World, record: LendingGrantRecord): Promise<boolean> {
  const fetcher = world.fetchAs("fintech-lender");
  const inbox = await membersOf(fetcher, podUrl(world, "fintech-lender", "inbox/"));
  for (const url of inbox) {
    if (withdrawnGrant(url) !== record.code) continue;
    const receipt = new ConsentReceipt(url, await readDataset(fetcher, url), DataFactory);
    if (receipt.policyIri === record.policy && receipt.issued.getTime() === record.since.getTime())
      return true;
  }
  return false;
}

async function sendWithdrawal(world: World, code: LendingGrantCode): Promise<string> {
  const fetcher = maya(world);
  const url = mayaUrl(world, `consents/${slugOf(code)}-withdrawn`);
  const receipt = new ConsentReceipt(url, await readDataset(fetcher, url), DataFactory);
  const spec = LENDING_GRANTS[code];
  const [first, ...rest] = [...receipt.targetIris].sort();
  if (first === undefined) throw new Error(`${code}'s withdrawal names no resource`);
  return postResource(
    fetcher,
    podUrl(world, spec.to, "inbox/"),
    `${WITHDRAWAL_SLUG_PREFIX}${slugOf(code)}`,
    (iri) =>
      buildConsentReceipt({
        consentStatus: receipt.consentStatus,
        dataController: receipt.dataControllerIri,
        dataSubject: receipt.dataSubjectIri,
        iri,
        issued: receipt.issued,
        moreTargets: rest,
        policy: lendingPolicyUrl(world, code),
        purpose: receipt.purposeIri ?? DPV.ServiceProvision,
        target: first,
      }),
  );
}

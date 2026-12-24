// AUTHORED-BY Claude Opus 5.5
/**
 * Wrenfield Mutual's claims desk (steps 2, 3 and 7). Every read of Alex's pod is made as the
 * insurer, so the pod decides it under grant C1; the insurer's own records are written in its own
 * pod: the claim case with its log, the pointers to the credentials it checked (never a copy of
 * those), and the claim file it must keep to show how it handled the claim (`fileCopy`). Alex can
 * change the incident report at any time, so the desk copies it as it reads it, logs its digest,
 * and can tell later whether it has changed (`reportNow`).
 */

import { parseRdf } from "@jeswr/fetch-rdf";
import {
  buildClaimCase,
  buildCredentialPointer,
  buildDamageReport,
  buildDeliveredDocument,
  type CaseStatusIri,
  CLAIM_SCHEMA,
  ClaimCase,
  CredentialPointer,
  IdentityCredential,
  MORT,
  type MortgageResourceKind,
  MotorIncidentReport,
  MotorPolicyCredential,
  OtherPartyDetails,
  RESOURCE_TARGET_CLASSES,
  RepairEstimate,
  RepairInvoice,
} from "@mortgage/data-model";
import type { PodOwner } from "@mortgage/demo-kit/registry";
import { DataFactory } from "n3";
import { locked, withGrantLock } from "../mortgage/grant-lock.js";
import { membersOf } from "../mortgage/grants.js";
import { checkAtSource, digestOf } from "../mortgage/issuers.js";
import { refusalOf } from "../mortgage/reads.js";
import {
  at,
  podUrl,
  put,
  putResource,
  readDataset,
  readText,
  statusOf,
  type World,
  webid,
} from "../mortgage/world.js";
import { addToCaseLog, entryOf, type LogEntry, lastOf, parseCaseLog } from "./case-log.js";
import { alexUrl, dateLabel } from "./claim.js";
import { minutesAfter, nextMoment, onMoment } from "./clock.js";
import { checkEstimate, type EstimateCheck, splitBill, usd } from "./estimate.js";
import { CLAIM_NUMBER, DAMAGE, FIRST_RESERVE_USD, HANDLER, ORG_PATHS, PATHS } from "./facts.js";
import {
  approveClaimGrant,
  findClaimRequest,
  motorGrant,
  motorPolicyUrl,
  requestClaimGrant,
} from "./grants.js";
import { send, sendAndAnswer, slugOfKind } from "./messages.js";
import { PHOTO_TYPE } from "./photos.js";
import { readJob, takeAuthorisation, takeReferral } from "./repairer.js";

export const insurerCaseUrl = (world: Pick<World, "podOrigin">): string =>
  podUrl(world, "insurer", ORG_PATHS.insurerCase);

/** Wrenfield's claim record, if the claim has been reported. */
export async function readInsurerCase(world: World): Promise<ClaimCase | undefined> {
  const insurer = world.fetchAs("insurer");
  const url = insurerCaseUrl(world);
  if ((await statusOf(insurer, url)) !== 200) return undefined;
  return new ClaimCase(url, await readDataset(insurer, url), DataFactory);
}

const entry = (world: World, time: string, code: string, text: string): LogEntry => ({
  at: at(world, time),
  code,
  text,
});

interface CaseChange {
  readonly status?: CaseStatusIri;
  readonly acceptedEstimate?: string;
  readonly log: readonly LogEntry[];
  /** When it is written: a time on the world's day, or a moment. */
  readonly time: string | Date;
}

/**
 * Write the claim record: what changed, and the new lines of its log. One writer at a time: the
 * desk notes a changed report while it looks, and must not write over an approval.
 */
const writeCase = locked(async function writeCase(
  world: World,
  fields: CaseChange,
): Promise<ClaimCase> {
  const current = await readInsurerCase(world);
  const acceptedEstimate = fields.acceptedEstimate ?? current?.acceptedEstimateIri;
  const url = await putResource(
    world.fetchAs("insurer"),
    buildClaimCase({
      caseKind: MORT.CaseKind_InsuranceClaim,
      claimFile: alexUrl(world, PATHS.claim),
      claimNumber: CLAIM_NUMBER,
      customer: webid(world, "alex"),
      description: addToCaseLog(current?.description, fields.log),
      iri: insurerCaseUrl(world),
      modified: typeof fields.time === "string" ? at(world, fields.time) : fields.time,
      policy: motorPolicyUrl(world, "C1"),
      status:
        fields.status ??
        (current?.status as CaseStatusIri | undefined) ??
        CLAIM_SCHEMA.ActiveActionStatus,
      ...(acceptedEstimate === undefined ? {} : { acceptedEstimate }),
    }),
  );
  return new ClaimCase(url, await readDataset(world.fetchAs("insurer"), url), DataFactory);
});

const ACCESS_CODES = ["access-ended", "access-restored"] as const;

/**
 * Alex ended Wrenfield's access to the claim file, or gave it again: a line in the claim log.
 * Nothing is written before there is a claim, or when the log says so already.
 */
export async function logAccess(
  world: World,
  change: "ended" | "restored",
  moment: Date,
): Promise<void> {
  const current = await readInsurerCase(world);
  if (current === undefined) return;
  const log = parseCaseLog(current.description);
  const ended = lastOf(log, ACCESS_CODES)?.code === "access-ended";
  if (ended === (change === "ended")) return;
  const text =
    change === "restored"
      ? "Alex gave us access to the claim file again."
      : entryOf(log, "paid") === undefined
        ? "Alex ended our access to the claim file. The claim waits until Alex shares it again."
        : "Alex ended our access to the claim file. We carry on from our own copies.";
  await writeCase(world, { log: [{ at: moment, code: `access-${change}`, text }], time: moment });
}

/** What reporting answers before there is a claim file. */
export const NOT_STARTED =
  "You have not started a claim file yet. Start it in your wallet, then report it here.";

/**
 * Step 2. Alex reports the claim on Wrenfield's claims page. Wrenfield asks for C1 (an ODRL
 * request in Alex's inbox), Alex approves it there and then (the agreement, the consent record
 * and the ACL change, under the one lock every writer of Alex's grants takes), and Wrenfield
 * reads the incident report and opens its claim record: its number, the loss, the handler.
 * Pressing again changes nothing.
 */
export async function reportClaim(world: World): Promise<ClaimCase> {
  const existing = await readInsurerCase(world);
  // Nothing to report yet: a visitor who skipped the start would get an open claim about nothing.
  if ((await statusOf(world.fetchAs("alex"), alexUrl(world, PATHS.incident))) !== 200)
    throw new Error(NOT_STARTED);
  // Without a claim record the approval may have broken off before its access rules: finish it.
  if (existing === undefined || (await motorGrant(world, "C1"))?.state !== "active") {
    const request =
      (await findClaimRequest(world, "C1")) ?? (await requestClaimGrant(world, "C1", "09:30"));
    const again = await withGrantLock(world, async (held) => {
      // Another tab may have approved it while this one waited for the lock.
      if (existing !== undefined && (await motorGrant(held, "C1"))?.state === "active") return;
      const moment = existing === undefined ? at(held, "09:32") : await nextMoment(held);
      const [then, time] = onMoment(held, moment);
      await approveClaimGrant(then, request, time);
      return moment;
    });
    if (existing !== undefined && again !== undefined) await logAccess(world, "restored", again);
  }
  if (existing !== undefined) return existing;
  const incident = await readIncident(world);
  const lossDay = incident?.occurredAt ?? at(world, "09:30");
  return writeCase(world, {
    log: [
      entry(world, "09:33", "reported", "Alex Rivera reported the claim online."),
      entry(
        world,
        "09:33",
        "loss",
        `Loss on ${dateLabel(lossDay)}${incident === undefined ? "" : `, ${incident.location}`}.`,
      ),
      entry(world, "09:34", "assigned", `Assigned to ${HANDLER.name}, ${HANDLER.role}.`),
    ],
    status: CLAIM_SCHEMA.ActiveActionStatus,
    time: "09:34",
  });
}

/** The incident report as Wrenfield reads it; `undefined` when Alex has not started a claim file. */
async function readIncident(world: World): Promise<MotorIncidentReport | undefined> {
  const insurer = world.fetchAs("insurer");
  const url = alexUrl(world, PATHS.incident);
  if ((await statusOf(insurer, url)) !== 200) return undefined;
  return new MotorIncidentReport(url, await readDataset(insurer, url), DataFactory);
}

/**
 * Keep a document Wrenfield relied on in its own claim file, as it read it. A copy already there
 * stays: a later version of the document is not the one the desk worked from. Returns what it filed.
 */
async function fileCopy(world: World, path: string, type = "text/turtle"): Promise<string> {
  const insurer = world.fetchAs("insurer");
  const copy = insurerFileUrl(world, path);
  if ((await statusOf(insurer, copy)) === 200) return readText(insurer, copy, type);
  const body = await readText(insurer, alexUrl(world, path), type);
  await put(insurer, copy, body, type);
  return body;
}

/** The path in Alex's vault of a photo named by its address. */
const photoPath = (world: World, url: string) => url.slice(alexUrl(world).length);

/** The log line of the desk's reading of the report, and the digest it carries. */
const REPORT_READ = "report-read";
const REPORT_CHANGED = "report-changed";
const digestIn = (text: string | undefined) => /\b[0-9a-f]{64}\b/.exec(text ?? "")?.[0];

/** The incident report in Alex's vault, compared with the version the desk worked from. */
export type ReportNow =
  /** It says what it said, whatever was changed and changed back in between. */
  | { readonly state: "same" }
  /** Alex has ended Wrenfield's access, so the desk cannot tell. */
  | { readonly state: "ended" }
  | {
      readonly state: "changed";
      /** When the desk read the version it worked from. */
      readonly readAt: Date;
      /** The date on the version in Alex's vault now. */
      readonly savedAt: Date;
      /** What happened, in the version the desk filed. */
      readonly read: string;
      /** What happened, in the version in Alex's vault now. */
      readonly now: string;
    };

/**
 * While the claim is open, the desk looks at the report again: is it still the one it read? What
 * it finds goes into the claim log, once: a new version, and access that has ended or come back.
 * `undefined` before the desk has read it, and once the payment is approved, when Wrenfield
 * works from its own copies.
 */
export async function reportNow(world: World): Promise<ReportNow | undefined> {
  const log = parseCaseLog((await readInsurerCase(world))?.description);
  const read = entryOf(log, REPORT_READ);
  if (read === undefined || entryOf(log, "paid") !== undefined) return undefined;
  const url = alexUrl(world, PATHS.incident);
  let body: string;
  try {
    body = await readText(world.fetchAs("insurer"), url, "text/turtle");
  } catch (error) {
    if (refusalOf(error) === undefined) throw error;
    await logAccess(world, "ended", deskMoment(world, log));
    return { state: "ended" };
  }
  await logAccess(world, "restored", deskMoment(world, log));
  const digest = digestOf(body);
  if (digest === digestIn(read.text)) return { state: "same" };
  const report = async (turtle: string) =>
    new MotorIncidentReport(
      url,
      await parseRdf(turtle, "text/turtle", { baseIRI: url }),
      DataFactory,
    );
  const now = await report(body);
  const filed = await report(
    await readText(world.fetchAs("insurer"), insurerFileUrl(world, PATHS.incident), "text/turtle"),
  );
  const same = now.description === filed.description;
  if (digestIn(lastOf(log, [REPORT_CHANGED])?.text) !== digest) {
    const moment = deskMoment(world, log, now.created);
    const text = same
      ? "Alex changed the report back to what we read."
      : "Alex changed the report after we read it. Our file keeps the version we read.";
    await writeCase(world, {
      log: [{ at: moment, code: REPORT_CHANGED, text: `${text} New fingerprint ${digest}.` }],
      time: moment,
    });
  }
  if (same) return { state: "same" };
  return {
    now: now.description,
    read: filed.description,
    readAt: read.at,
    savedAt: now.created,
    state: "changed",
  };
}

/** When the desk notices something: after its last line, and after what it noticed. */
function deskMoment(world: World, log: readonly LogEntry[], noticed?: Date): Date {
  const before = [log.at(-1)?.at, noticed].flatMap((moment) =>
    moment === undefined ? [] : [minutesAfter(moment, 1).getTime()],
  );
  return new Date(Math.max(at(world, "09:00").getTime(), ...before));
}

/** Where Wrenfield's claim file keeps its copy of a document of Alex's claim folder. */
export const insurerFileUrl = (world: Pick<World, "podOrigin">, path: string): string =>
  podUrl(world, "insurer", `${ORG_PATHS.insurerFile}${path.slice(PATHS.claim.length)}`);

/** A credential the desk checked at source, and the pointer it kept. */
export interface DeskCheck {
  readonly label: string;
  readonly url: string;
  readonly verified: boolean;
  readonly errors: readonly string[];
  readonly pointer: string;
  /** The credential as read from Alex's vault, for the screen and the coverage check. Not kept. */
  readonly body: string;
}

async function checkAndKeep(
  world: World,
  label: string,
  path: string,
  kind: MortgageResourceKind,
  issuer: PodOwner,
  pointerPath: string,
  time: string,
): Promise<DeskCheck> {
  const url = alexUrl(world, path);
  const check = await checkAtSource(world, "insurer", url, kind, [issuer], time);
  const pointer = podUrl(world, "insurer", pointerPath);
  const errors = check.result.errors.map((error) => error.code);
  if (!check.result.verified)
    return { body: check.body, errors, label, pointer, url, verified: false };
  await putResource(
    world.fetchAs("insurer"),
    buildCredentialPointer({
      asOf: new Date(check.result.credential?.validFrom ?? at(world, time)),
      checkedAt: at(world, time),
      credentialType: RESOURCE_TARGET_CLASSES[kind],
      iri: pointer,
      issuer: webid(world, issuer),
      sha256: digestOf(check.body),
      signatureVerified: true,
      statusChecked: true,
      url,
    }),
  );
  world.note({
    kind: "verified",
    org: "insurer",
    refs: [url, pointer],
    text: `${label}: the signature, the issuer and whether it was cancelled, all checked. Wrenfield keeps a record of the check, not a copy.`,
  });
  return { body: check.body, errors, label, pointer, url, verified: true };
}

/** Is this policy document, byte for byte, the one Wrenfield's own record says it issued? */
async function isOurPolicy(world: World, body: string): Promise<boolean> {
  const url = podUrl(world, "insurer", ORG_PATHS.policyIssuance);
  const dataset = await readDataset(world.fetchAs("insurer"), url);
  return new CredentialPointer(url, dataset, DataFactory).sha256 === digestOf(body);
}

/** What the desk read in the two credentials. */
export interface DeskFacts {
  readonly driver: { readonly name: string; readonly address: string; readonly validUntil?: Date };
  readonly policy: {
    readonly number: string;
    readonly coverages: readonly string[];
    readonly deductibleUsd: number;
    readonly start: Date;
    readonly end: Date;
    readonly car: string;
  };
}

/** What the claims desk read and wrote in step 3. */
export interface DeskReview {
  readonly facts: DeskFacts;
  /** The coverage questions, answered from the policy and the incident report. */
  readonly cover: readonly EstimateCheck[];
  readonly checks: readonly DeskCheck[];
  readonly incident: MotorIncidentReport;
  readonly otherParty: OtherPartyDetails | undefined;
  /** The photos as the insurer read them (SVG documents). */
  readonly photos: readonly { url: string; svg: string }[];
  readonly damageReport: string;
  /** Anvil's access request, which the referral produced, in Alex's inbox. */
  readonly repairerRequest: string;
}

/** The desk reads the incident report, the other driver's details and the photos. */
export async function readClaimAsInsurer(
  world: World,
): Promise<Pick<DeskReview, "incident" | "otherParty" | "photos">> {
  const insurer = world.fetchAs("insurer");
  const incidentUrl = alexUrl(world, PATHS.incident);
  const incident = new MotorIncidentReport(
    incidentUrl,
    await readDataset(insurer, incidentUrl),
    DataFactory,
  );
  const otherPartyUrl = incident.otherPartyIri;
  const otherParty =
    otherPartyUrl === undefined
      ? undefined
      : new OtherPartyDetails(
          otherPartyUrl,
          await readDataset(insurer, otherPartyUrl),
          DataFactory,
        );
  const photos: { url: string; svg: string }[] = [];
  for (const url of incident.photos)
    photos.push({ svg: await readText(insurer, url, PHOTO_TYPE), url });
  return { incident, otherParty, photos };
}

async function deskFacts(
  world: World,
  checks: readonly DeskCheck[],
  incident: MotorIncidentReport,
): Promise<{ facts: DeskFacts; cover: EstimateCheck[] }> {
  const parsed = async (path: string) => {
    const url = alexUrl(world, path);
    const body = checks.find((check) => check.url === url)?.body ?? "";
    return { dataset: await parseRdf(body, "text/turtle", { baseIRI: url }), url };
  };
  const licenceDoc = await parsed(PATHS.licence);
  const licence = new IdentityCredential(licenceDoc.url, licenceDoc.dataset, DataFactory);
  const policyDoc = await parsed(PATHS.policy);
  const policy = new MotorPolicyCredential(policyDoc.url, policyDoc.dataset, DataFactory)
    .credentialSubject;
  const { address, name } = licence.credentialSubject;
  const loss = incident.occurredAt.getTime();
  return {
    cover: [
      {
        label: "The policy was in force on the day of the loss",
        // The policy runs to the end of its last day.
        ok: loss >= policy.policyStart.getTime() && loss < policy.policyEnd.getTime() + 86_400_000,
      },
      {
        label: "The damaged car is the insured car (same vehicle number)",
        ok: policy.vehicle.vin !== undefined && policy.vehicle.vin === incident.vehicle.vin,
      },
      { label: "The policy has collision coverage", ok: policy.coverages.includes("Collision") },
    ],
    facts: {
      driver: {
        address: `${address.streetAddress}, ${address.addressLocality}`,
        name,
        ...(licence.validUntil === undefined ? {} : { validUntil: licence.validUntil }),
      },
      policy: {
        car: policy.vehicle.name,
        coverages: policy.coverages,
        deductibleUsd: policy.deductibleUsd,
        end: policy.policyEnd,
        number: policy.policyNumber,
        start: policy.policyStart,
      },
    },
  };
}

/**
 * Step 3. The handler checks the driver licence (signed by State Online Services) and the motor
 * policy (signed by Wrenfield itself) at source, reads the claim file, writes the damage report
 * into Alex's claim folder and refers the job to Anvil, whose back office asks Alex for C2.
 */
export async function checkClaim(world: World): Promise<DeskReview> {
  const checks = [
    await checkAndKeep(
      world,
      "Driver's licence",
      PATHS.licence,
      "identity-credential",
      "state",
      ORG_PATHS.insurerLicenceCheck,
      "10:00",
    ),
    await checkAndKeep(
      world,
      "Auto policy",
      PATHS.policy,
      "motor-policy-credential",
      "insurer",
      ORG_PATHS.insurerPolicyCheck,
      "10:01",
    ),
  ];
  const failed = checks.filter((check) => !check.verified);
  if (failed.length > 0) {
    throw new Error(
      failed
        .map((check) => `${check.label} failed its check: ${check.errors.join(", ")}`)
        .join("; "),
    );
  }
  if (!(await isOurPolicy(world, checks[1]?.body ?? "")))
    throw new Error("The auto policy in the vault is not the one in our policy record");
  const { incident, otherParty, photos } = await readClaimAsInsurer(world);
  // What the assessment rests on, kept as it was read: Alex can change these at any time.
  const report = await fileCopy(world, PATHS.incident);
  if (otherParty !== undefined) await fileCopy(world, PATHS.otherParty);
  for (const photo of photos) await fileCopy(world, photoPath(world, photo.url), PHOTO_TYPE);
  const { cover, facts } = await deskFacts(world, checks, incident);
  const uncovered = cover.filter((answer) => !answer.ok);
  if (uncovered.length > 0) {
    throw new Error(
      `Coverage not confirmed: ${uncovered.map((answer) => answer.label).join("; ")}`,
    );
  }
  const damageReport = await putResource(
    world.fetchAs("insurer"),
    buildDamageReport({
      about: incident.value,
      created: at(world, "10:20"),
      creator: webid(world, "insurer"),
      damage: [...DAMAGE],
      description:
        "Assessed from the policyholder's photos. Covered under collision, after the deductible.",
      iri: alexUrl(world, PATHS.damageReport),
      name: `Damage report, claim ${CLAIM_NUMBER}`,
      photos: photos.map((photo) => photo.url),
      vehicle: {
        name: incident.vehicle.name,
        ...(incident.vehicle.vin === undefined ? {} : { vin: incident.vehicle.vin }),
        ...(incident.vehicle.color === undefined ? {} : { color: incident.vehicle.color }),
      },
    }),
  );
  // The referral, and Anvil's request to Alex, come before the case is updated: the case write is
  // the step's last event, so the request is in Alex's wallet by the time the step is done.
  const repairerRequest =
    (await findClaimRequest(world, "C2")) ?? (await referToRepairer(world, damageReport));
  await writeCase(world, {
    log: [
      entry(
        world,
        "10:01",
        "checked",
        "Driver's licence checked: signed by the state and current. Auto policy matches our policy record.",
      ),
      entry(
        world,
        "10:05",
        REPORT_READ,
        `Read Alex's report and filed a copy as read. Fingerprint ${digestOf(report)}.`,
      ),
      entry(
        world,
        "10:15",
        "covered",
        `Covered under collision. ${usd(facts.policy.deductibleUsd)} deductible applies.`,
      ),
      entry(
        world,
        "10:18",
        "reserve",
        `Damage reserve opened at ${usd(FIRST_RESERVE_USD)}, before an estimate.`,
      ),
      entry(world, "10:20", "assessed", "Damage report written into Alex's claim file."),
      entry(world, "10:25", "referred", "Referred to Anvil Collision Repair for an estimate."),
    ],
    time: "10:30",
  });
  return { checks, cover, damageReport, facts, incident, otherParty, photos, repairerRequest };
}

/** Refer the job to Anvil; resolves once Anvil has asked Alex for grant C2. */
async function referToRepairer(world: World, damageReport: string): Promise<string> {
  return sendAndAnswer(world, "repairer", {
    answer: (referral) => takeReferral(world, referral),
    look: () => findClaimRequest(world, "C2"),
    send: () =>
      send(world, {
        from: "insurer",
        kind: MORT.MessageKind_RepairReferral,
        objects: [damageReport],
        summary: `Repair referral for claim ${CLAIM_NUMBER}: ask the policyholder for the damage report and the photos.`,
        time: "10:25",
        to: "repairer",
      }),
    slug: slugOfKind(MORT.MessageKind_RepairReferral),
  });
}

/** What the desk shows of the estimate: the document it read, and the checks it ran on it. */
export interface EstimateReview {
  readonly estimate: RepairEstimate;
  readonly checks: readonly EstimateCheck[];
}

/**
 * The estimate, if there is one to look at. Before it is approved it is read where Anvil wrote it,
 * in Alex's claim folder; afterwards from Wrenfield's own claim file, so nothing of Alex's is read
 * once the desk has decided.
 */
export async function lookAtEstimate(
  world: World,
  approved: boolean,
): Promise<EstimateReview | undefined> {
  const insurer = world.fetchAs("insurer");
  const url = alexUrl(world, PATHS.estimate);
  let from = insurerFileUrl(world, PATHS.estimate);
  if (!approved) {
    if (!(await membersOf(insurer, alexUrl(world, PATHS.claim))).includes(url)) return undefined;
    from = url;
  }
  // The copy keeps the estimate's own address as its subject.
  const estimate = new RepairEstimate(url, await readDataset(insurer, from), DataFactory);
  return { checks: checkEstimate(estimate, alexUrl(world, PATHS.damageReport)), estimate };
}

/**
 * Step 7. The handler reads Anvil's estimate where Anvil wrote it, in Alex's claim folder, runs
 * the desk's checks on it, approves it, tells Anvil who pays what, and records the accepted
 * estimate on the claim. An estimate that fails a check is not approved.
 */
export async function approveEstimate(
  world: World,
): Promise<EstimateReview & { readonly claim: ClaimCase }> {
  const url = alexUrl(world, PATHS.estimate);
  const estimate = new RepairEstimate(
    url,
    await readDataset(world.fetchAs("insurer"), url),
    DataFactory,
  );
  const current = await readInsurerCase(world);
  if (current?.acceptedEstimateIri === url) {
    return {
      checks: checkEstimate(estimate, alexUrl(world, PATHS.damageReport)),
      claim: current,
      estimate,
    };
  }
  const checks = checkEstimate(estimate, alexUrl(world, PATHS.damageReport));
  const failed = checks.filter((check) => !check.ok);
  if (failed.length > 0) {
    throw new Error(`Estimate not approved: ${failed.map((check) => check.label).join("; ")}`);
  }
  const bill = splitBill(estimate);
  // Alex may have ended the access and given it again in the meantime: the log stays in order.
  const usual = at(world, "15:00").getTime();
  const approvedAt = new Date(Math.max(usual, (await nextMoment(world)).getTime()));
  const [then, time] = onMoment(world, approvedAt);
  const [soon, soonTime] = onMoment(world, minutesAfter(approvedAt, 1));
  await fileCopy(world, PATHS.estimate);
  await sendAndAnswer(world, "repairer", {
    answer: (authorisation) => takeAuthorisation(world, authorisation),
    look: async () => {
      const job = await readJob(world);
      return job?.acceptedEstimateIri === url ? job : undefined;
    },
    send: () =>
      send(then, {
        from: "insurer",
        kind: MORT.MessageKind_RepairAuthorisation,
        objects: [url],
        summary: `Estimate ${estimate.estimateNumber} approved on claim ${CLAIM_NUMBER}. Wrenfield pays ${usd(bill.insurerUsd)}, the customer pays the ${usd(bill.customerUsd)} deductible.`,
        time,
        to: "repairer",
      }),
    slug: slugOfKind(MORT.MessageKind_RepairAuthorisation),
  });
  const claim = await writeCase(world, {
    acceptedEstimate: url,
    log: [
      entry(
        then,
        time,
        "approved",
        `Estimate ${estimate.estimateNumber} approved at ${usd(bill.totalUsd)}. Wrenfield pays ${usd(bill.insurerUsd)}, Alex pays ${usd(bill.customerUsd)}.`,
      ),
      entry(
        soon,
        soonTime,
        "reserve-set",
        `Damage reserve changed from ${usd(FIRST_RESERVE_USD)} to ${usd(bill.insurerUsd)}.`,
      ),
    ],
    time: minutesAfter(approvedAt, 2),
  });
  return { checks, claim, estimate };
}

/** What Wrenfield adds to its own claim file at settlement. The rest it filed as it read it. */
const FILED = [PATHS.damageReport, PATHS.invoice] as const;

/** The other driver's details as the desk filed them, if Alex gave any. */
async function filedOtherParty(world: World): Promise<OtherPartyDetails | undefined> {
  const insurer = world.fetchAs("insurer");
  const copy = insurerFileUrl(world, PATHS.otherParty);
  if ((await statusOf(insurer, copy)) !== 200) return undefined;
  const url = alexUrl(world, PATHS.otherParty);
  return new OtherPartyDetails(url, await readDataset(insurer, copy), DataFactory);
}

/**
 * Step 8, Wrenfield's part. Anvil has filed its invoice: Wrenfield reads it, checks it against the
 * estimate it approved, files the documents it must keep, writes Alex a settlement letter, and
 * records the payment and the recovery it opens against the other driver's insurer. Does nothing
 * when the claim was settled before. When Alex has ended Wrenfield's access, the vault refuses the
 * invoice and the claim stays unpaid ({@link PodRequestError}). `from` is when the desk starts.
 */
export async function settleClaim(
  world: World,
  from: Date = at(world, "16:01"),
): Promise<ClaimCase | undefined> {
  const current = await readInsurerCase(world);
  if (current === undefined) return undefined;
  if (entryOf(parseCaseLog(current.description), "paid") !== undefined) return current;
  const url = alexUrl(world, PATHS.invoice);
  const invoice = new RepairInvoice(
    url,
    await readDataset(world.fetchAs("insurer"), url),
    DataFactory,
  );
  const approved = (await lookAtEstimate(world, current.acceptedEstimateIri !== undefined))
    ?.estimate;
  if (
    current.acceptedEstimateIri === undefined ||
    invoice.estimateIri !== current.acceptedEstimateIri ||
    invoice.totalUsd !== approved?.totalUsd
  ) {
    throw new Error(`Invoice ${invoice.invoiceNumber} does not match the approved estimate`);
  }
  const otherParty = await filedOtherParty(world);
  for (const path of FILED) await fileCopy(world, path);
  const bill = splitBill(invoice);
  const recovery =
    otherParty === undefined
      ? ""
      : ` We will ask ${otherParty.insurerName}, the other driver's insurer, to pay the money back, and include your deductible in what we ask for.`;
  await putResource(
    world.fetchAs("insurer"),
    buildDeliveredDocument({
      about: alexUrl(world, PATHS.incident),
      creator: webid(world, "insurer"),
      description: `The repair cost ${usd(bill.totalUsd)}. You pay Anvil your ${usd(bill.customerUsd)} deductible. We pay Anvil the other ${usd(bill.insurerUsd)}.${recovery}`,
      identifier: CLAIM_NUMBER,
      iri: alexUrl(world, PATHS.settlement),
      issued: minutesAfter(from, 2),
      name: "Settlement letter",
    }),
  );
  return writeCase(world, {
    log: [
      {
        at: from,
        code: "invoice",
        text: `Invoice ${invoice.invoiceNumber} for ${usd(bill.totalUsd)} matches the approved estimate.`,
      },
      {
        at: minutesAfter(from, 1),
        code: "paid",
        text: `Payment of ${usd(bill.insurerUsd)} to Anvil approved. Settlement letter sent to Alex.`,
      },
      ...(otherParty === undefined
        ? []
        : [
            {
              at: minutesAfter(from, 3),
              code: "recovery",
              text: `Recovery opened against ${otherParty.insurerName}: ${usd(bill.totalUsd)}, including Alex's ${usd(bill.customerUsd)} deductible.`,
            },
          ]),
    ],
    time: minutesAfter(from, 3),
  });
}

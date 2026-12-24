// AUTHORED-BY Claude Opus 5.5
/**
 * Anvil Collision Repair's side (steps 4, 5, 8 and 9, and its back office). Every read of Alex's
 * pod is made as the repairer, so the pod decides it under grant C2: the damage report and the
 * photos, and nothing else. Anvil keeps its own job record, with its own copies of the estimate and
 * the invoice it wrote, in its own pod.
 */

import {
  buildClaimCase,
  buildRepairEstimate,
  buildRepairInvoice,
  type CaseStatusIri,
  CLAIM_SCHEMA,
  ClaimCase,
  DamageReport,
  MORT,
  type MortgageResource,
  RepairEstimate,
  RepairInvoice,
} from "@mortgage/data-model";
import { DataFactory } from "n3";
import {
  at,
  documentUrl,
  PodRequestError,
  podUrl,
  putResource,
  readDataset,
  readText,
  statusOf,
  toTurtle,
  type World,
  webid,
} from "../mortgage/world.js";
import { addToCaseLog, type LogEntry } from "./case-log.js";
import { alexUrl } from "./claim.js";
import { minutesAfter, onMoment } from "./clock.js";
import { estimateLines, splitBill, usd } from "./estimate.js";
import {
  CLAIM_NUMBER,
  DAY,
  ESTIMATE,
  ORG_PATHS,
  PATHS,
  PHOTOS,
  REPAIR_ORDER,
  WORKSHOP_LOG,
} from "./facts.js";
import { findClaimRequest, motorPolicyUrl, readGrantNotice, requestClaimGrant } from "./grants.js";
import { answerMotorOnce, messageIn, readMotorMessage, send, slugOfKind } from "./messages.js";
import { PHOTO_TYPE } from "./photos.js";

export const jobUrl = (world: Pick<World, "podOrigin">): string =>
  podUrl(world, "repairer", ORG_PATHS.repairerJob);

/** Anvil's job record, once Alex's grant has reached it. */
export async function readJob(world: World): Promise<ClaimCase | undefined> {
  const repairer = world.fetchAs("repairer");
  const url = jobUrl(world);
  if ((await statusOf(repairer, url)) !== 200) return undefined;
  return new ClaimCase(url, await readDataset(repairer, url), DataFactory);
}

/** Where Anvil keeps its own copy of the estimate or the invoice. */
const ownCopyUrl = (world: Pick<World, "podOrigin">, name: "estimate" | "invoice"): string =>
  podUrl(world, "repairer", `${ORG_PATHS.repairerFile}${name}`);

/** Anvil's own estimate and invoice, from its own pod (it may not read them back from Alex's). */
export async function readOwnPapers(
  world: World,
): Promise<{ estimate?: RepairEstimate; invoice?: RepairInvoice }> {
  const repairer = world.fetchAs("repairer");
  const read = async (name: "estimate" | "invoice") => {
    const url = ownCopyUrl(world, name);
    return (await statusOf(repairer, url)) === 200
      ? { dataset: await readDataset(repairer, url), url }
      : undefined;
  };
  const estimate = await read("estimate");
  const invoice = await read("invoice");
  return {
    ...(estimate && { estimate: new RepairEstimate(estimate.url, estimate.dataset, DataFactory) }),
    ...(invoice && { invoice: new RepairInvoice(invoice.url, invoice.dataset, DataFactory) }),
  };
}

const entry = (world: World, time: string, code: string, text: string): LogEntry => ({
  at: at(world, time),
  code,
  text,
});

async function writeJob(
  world: World,
  fields: {
    status?: CaseStatusIri;
    acceptedEstimate?: string;
    log: readonly LogEntry[];
    time: string;
  },
): Promise<ClaimCase> {
  const current = await readJob(world);
  const acceptedEstimate = fields.acceptedEstimate ?? current?.acceptedEstimateIri;
  const url = await putResource(
    world.fetchAs("repairer"),
    buildClaimCase({
      caseKind: MORT.CaseKind_RepairJob,
      claimFile: alexUrl(world, PATHS.claim),
      claimNumber: REPAIR_ORDER,
      customer: webid(world, "alex"),
      description: addToCaseLog(current?.description, fields.log),
      iri: jobUrl(world),
      modified: at(world, fields.time),
      policy: motorPolicyUrl(world, "C2"),
      status:
        fields.status ??
        (current?.status as CaseStatusIri | undefined) ??
        CLAIM_SCHEMA.ActiveActionStatus,
      ...(acceptedEstimate === undefined ? {} : { acceptedEstimate }),
    }),
  );
  return new ClaimCase(url, await readDataset(world.fetchAs("repairer"), url), DataFactory);
}

/**
 * Create a document in Alex's claim folder unless it is there already. Anvil may write its two
 * documents but not read them back (C2 has no Read on them), so it asks the pod to refuse an
 * overwrite (`If-None-Match: *`) instead of looking first. Returns whether it was written.
 */
async function createOnce(world: World, resource: MortgageResource): Promise<boolean> {
  const url = documentUrl(resource.value);
  const response = await world.fetchAs("repairer")(url, {
    body: await toTurtle(resource),
    headers: { "content-type": "text/turtle", "if-none-match": "*" },
    method: "PUT",
  });
  if (response.status === 412) return false;
  if (!response.ok) throw new PodRequestError("PUT", url, response.status);
  return true;
}

// --- Back office ---------------------------------------------------------------------------------

/**
 * Wrenfield's referral landed: Anvil asks Alex for C2 (an ODRL request in Alex's inbox). Returns
 * the request's URL, or `undefined` when another caller holds the referral.
 */
export function takeReferral(world: World, referralUrl: string): Promise<string | undefined> {
  return answerMotorOnce(world, "repairer", referralUrl, "10:26", async () => {
    await readMotorMessage(world, "repairer", referralUrl);
    // One request per job: a referral repeated after Anvil has asked changes nothing.
    return (await findClaimRequest(world, "C2")) ?? requestClaimGrant(world, "C2", "10:26");
  });
}

/** Alex's wallet sent Anvil a copy of its agreement: Anvil opens the job record. */
export function takeGrantNotice(world: World, noticeUrl: string): Promise<ClaimCase | undefined> {
  return answerMotorOnce(world, "repairer", noticeUrl, "11:01", async () => {
    const notice = await readGrantNotice(world, "repairer", noticeUrl);
    if (notice.grantCode !== "C2") throw new Error(`unexpected grant notice ${notice.grantCode}`);
    return (
      (await readJob(world)) ??
      writeJob(world, {
        log: [
          entry(
            world,
            "11:02",
            "opened",
            `Job opened on Wrenfield claim ${CLAIM_NUMBER}. Alex shared the damage report and the photos.`,
          ),
        ],
        status: CLAIM_SCHEMA.ActiveActionStatus,
        time: "11:02",
      })
    );
  });
}

/** Wrenfield authorised the repair: the job record names the accepted estimate. */
export function takeAuthorisation(
  world: World,
  authorisationUrl: string,
): Promise<ClaimCase | undefined> {
  return answerMotorOnce(world, "repairer", authorisationUrl, "15:01", async () => {
    const message = await readMotorMessage(world, "repairer", authorisationUrl);
    const estimate = [...message.objectIris].find((url) => url === alexUrl(world, PATHS.estimate));
    if (estimate === undefined) throw new Error("the authorisation names no estimate of this job");
    // Usually 3 PM on the day of the estimate; later when Wrenfield had lost its access for a while.
    const [then, time] = onMoment(world, minutesAfter(message.published, 1));
    return writeJob(then, {
      acceptedEstimate: estimate,
      log: [
        entry(then, time, "approved", message.summary ?? "Estimate approved by Wrenfield."),
        entry(then, time, "parts", "Parts ordered."),
      ],
      time,
    });
  });
}

// --- The job card ---------------------------------------------------------------------------------

/** What the job card reads from Alex's pod: exactly the two things C2 allows. */
export interface JobView {
  readonly damageReport: DamageReport;
  readonly photos: readonly { url: string; svg: string }[];
}

/** Anvil reads the damage report and the photos it names. A refusal is thrown. */
export async function openJob(world: World): Promise<JobView> {
  const repairer = world.fetchAs("repairer");
  const url = alexUrl(world, PATHS.damageReport);
  const damageReport = new DamageReport(url, await readDataset(repairer, url), DataFactory);
  const photos: { url: string; svg: string }[] = [];
  for (const photo of damageReport.photos) {
    photos.push({ svg: await readText(repairer, photo, PHOTO_TYPE), url: photo });
  }
  return { damageReport, photos };
}

/**
 * Step 5. The workshop opens the job (the damage report and the photos), prices the work, keeps its
 * own copy and logs it, then writes the estimate into Alex's claim folder, where Wrenfield will
 * read it. Writing again changes nothing.
 */
export async function sendEstimate(
  world: World,
): Promise<JobView & { readonly estimate: RepairEstimate }> {
  const view = await openJob(world);
  const build = (iri: string) =>
    buildRepairEstimate({
      about: view.damageReport.value,
      created: at(world, "11:40"),
      creator: webid(world, "repairer"),
      estimateNumber: ESTIMATE.estimateNumber,
      iri,
      lineItems: estimateLines(),
      name: `Repair estimate ${ESTIMATE.estimateNumber}`,
    });
  const estimate = build(alexUrl(world, PATHS.estimate));
  if ((await readJob(world)) !== undefined) {
    await putResource(world.fetchAs("repairer"), build(ownCopyUrl(world, "estimate")));
    await writeJob(world, {
      log: [
        entry(
          world,
          "11:40",
          "estimated",
          `Estimate ${ESTIMATE.estimateNumber} written: ${usd(estimate.totalUsd)}.`,
        ),
      ],
      time: "11:40",
    });
  }
  await createOnce(world, estimate);
  return { ...view, estimate };
}

/**
 * Step 8, Anvil's part. The car is ready: Anvil files its invoice in Alex's claim folder, keeps
 * its own copy, and tells Wrenfield. `closeJob` follows once Wrenfield has answered.
 */
export async function fileInvoice(world: World): Promise<RepairInvoice> {
  const url = alexUrl(world, PATHS.invoice);
  const build = (iri: string) =>
    buildRepairInvoice({
      created: at(world, "15:55"),
      creator: webid(world, "repairer"),
      estimate: alexUrl(world, PATHS.estimate),
      invoiceNumber: ESTIMATE.invoiceNumber,
      iri,
      lineItems: estimateLines(),
      name: `Invoice ${ESTIMATE.invoiceNumber}`,
    });
  const invoice = build(url);
  if ((await readJob(world))?.completed === true) return invoice;
  await putResource(world.fetchAs("repairer"), build(ownCopyUrl(world, "invoice")));
  // Filed by a page that closed before it told Wrenfield: tell it now.
  const completion = slugOfKind(MORT.MessageKind_RepairCompletion);
  if (
    (await createOnce(world, invoice)) ||
    (await messageIn(world, "insurer", completion)) === undefined
  ) {
    await send(world, {
      from: "repairer",
      kind: MORT.MessageKind_RepairCompletion,
      objects: [url],
      summary: `Repair on claim ${CLAIM_NUMBER} complete. Invoice ${ESTIMATE.invoiceNumber} is in the customer's claim file.`,
      time: "15:56",
      to: "insurer",
    });
  }
  return invoice;
}

/**
 * Anvil closes the job in its own record, with the workshop's log of the days in between. `paid`:
 * has Wrenfield approved the payment? It cannot when Alex has ended its access to the claim file.
 */
export async function closeJob(
  world: World,
  invoice: RepairInvoice,
  paid: boolean,
): Promise<ClaimCase> {
  const before = await readJob(world);
  if (before?.completed === true) return before;
  const bill = splitBill(invoice);
  return writeJob(world, {
    log: [
      ...WORKSHOP_LOG.map(([days, time, code, text]) => ({
        at: world.calendar.clock(DAY.estimate + days, time),
        code,
        text,
      })),
      entry(
        world,
        "15:55",
        "invoiced",
        `Invoice ${invoice.invoiceNumber} filed: ${usd(bill.insurerUsd)} due from Wrenfield, ${usd(bill.customerUsd)} from Alex at pick-up.`,
      ),
      paid
        ? paymentLine(at(world, "16:02"))
        : entry(
            world,
            "16:02",
            "unpaid",
            "Wrenfield could not open the invoice. Payment waits for Alex to share the claim file with it again.",
          ),
    ],
    status: CLAIM_SCHEMA.CompletedActionStatus,
    time: "16:05",
  });
}

const paymentLine = (moment: Date): LogEntry => ({
  at: moment,
  code: "paid",
  text: "Wrenfield approved its payment.",
});

/** Wrenfield approved a payment that had to wait: Anvil's job record says so. */
export function recordPayment(world: World, moment: Date): Promise<ClaimCase> {
  const [then, time] = onMoment(world, moment);
  return writeJob(then, { log: [paymentLine(moment)], time });
}

/**
 * Step 9. The workshop opens the photos again. The answer is the pod's: after the job, 403.
 * Returns the status and, when the pod allowed the read, the photo; never throws on a refusal.
 */
export async function openPhotosAgain(
  world: World,
): Promise<{ url: string; status: number; svg?: string }> {
  const url = alexUrl(world, `${PATHS.photos}${PHOTOS[0].file}`);
  const response = await world.fetchAs("repairer")(url, { headers: { accept: PHOTO_TYPE } });
  if (!response.ok) return { status: response.status, url };
  return { status: response.status, svg: await response.text(), url };
}

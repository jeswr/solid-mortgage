// AUTHORED-BY GPT-6.3 Astra
/** Juniper's processing policy. Both the desk and its actions check what the loan file contains. */
import {
  ClosingDisclosure,
  CredentialPointer,
  DeliveredDocument,
  LoanEstimate,
  MORT,
  SCHEMA,
  ServiceOrder,
  UnderwritingDecision,
} from "@mortgage/data-model";
import { earliestConsummationAfterClosingDisclosure, isoDate } from "@mortgage/demo-kit/calendar";
import { ACL } from "./acl.js";
import { CONFIRMATIONS, LOAN } from "./facts.js";
import { GRANTS, grantRecords, readAcl, termEnded } from "./grants.js";
import { isOk, type LoadedResource, loadWrapped } from "./reads.js";
import { PodRequestError, podUrl, statusOf, type World, webid } from "./world.js";

/** This joint walkthrough needs the indicated delivery route to finish each action.
 * Losing a permission calls for follow-up, not a decision about the application. */
export const ORDER_HOLD =
  "Orders on hold. Confirm permission with Alex or agree on another way to deliver the reports.";
export const APPRAISAL_HOLD =
  "Appraisal on hold. Juniper needs another way to give Alex a copy. Contact the processor.";
export const EMPLOYMENT_HOLD =
  "Employment check on hold. Confirm permission with Alex or arrange another way to verify employment.";

export const CLOSING_HOLD =
  "Closing is on hold. Check Juniper’s and Sextant’s access in Sharing before signing.";

/** A reload can leave a receipt with some of its rules still missing. */
export async function rulesReady(world: World, code: "G4" | "G5" | "G6"): Promise<boolean> {
  const alex = world.fetchAs("alex");
  for (const permission of GRANTS[code].permissions) {
    const agent = webid(world, permission.to ?? GRANTS[code].to);
    for (const path of permission.paths) {
      const target = podUrl(world, "alex", path);
      const url = `${target}.acl`;
      const rules = await readAcl(alex, url).catch((error: unknown) => {
        if (error instanceof PodRequestError && error.status === 404) return [];
        throw error;
      });
      if (
        !rules.some(
          (rule) =>
            rule.agent.has(agent) &&
            (path.endsWith("/") ? rule.default === target : rule.accessTo === target) &&
            permission.modes.every((mode) => rule.mode.has(`${ACL}${mode}`)),
        )
      )
        return false;
    }
  }
  return true;
}

/** The two parties need to deliver the signed documents and escrow statement
 * before anyone can safely commit Alex to this closing. */
export async function requireClosingAccess(world: World): Promise<void> {
  const records = await grantRecords(world);
  for (const code of ["G4", "G6"] as const) {
    const record = records.find((grant) => grant.code === code);
    if (
      record?.state !== "active" ||
      (await termEnded(world, record.agreement)) ||
      !(await rulesReady(world, code))
    )
      throw new Error(CLOSING_HOLD);
  }
}

/** Juniper checks its own file before releasing instructions, even on a stale tab. */
export async function requireClosing(world: World): Promise<void> {
  const lender = world.fetchAs("lender");
  const file = (path: string) => podUrl(world, "lender", `loans/${LOAN.loanNumber}/${path}`);
  const decision = await loadWrapped(lender, file("decision"), UnderwritingDecision);
  if (!isOk(decision) || decision.value.decisionStatus !== MORT.DecisionStatus_Approved)
    throw new Error("Wait for Juniper to issue the clear to close.");
  const cd = await loadWrapped(lender, file("records/closing-disclosure"), ClosingDisclosure);
  if (
    !isOk(cd) ||
    !cd.value.receivedDate ||
    (await statusOf(lender, podUrl(world, "lender", CONFIRMATIONS["closing-disclosure"]))) !== 200
  )
    throw new Error("Wait for Alex to confirm receipt of the Closing Disclosure.");
  const earliest = earliestConsummationAfterClosingDisclosure(isoDate(cd.value.receivedDate));
  const scheduled = isoDate(cd.value.closingDate);
  if (world.calendar.date(world.day) !== scheduled || scheduled < earliest)
    throw new Error("Check the scheduled signing date and the Closing Disclosure waiting period.");
  await requireClosingAccess(world);
}

/** A filing at Juniper alone cannot release the documents to the county. */
export async function requireSettlement(world: World): Promise<void> {
  const url = podUrl(world, "lender", `loans/${LOAN.loanNumber}/records/initial-escrow-statement`);
  const copy = podUrl(world, "alex", "mortgage/juniper/initial-escrow-statement");
  if (
    (await statusOf(world.fetchAs("lender"), url)) !== 200 ||
    (await statusOf(world.fetchAs("alex"), copy)) !== 200
  )
    throw new Error(
      "Wait for signing and settlement before submitting the documents to the county.",
    );
}

export type OrderState = "none" | "processing" | "delivered";

export const orderState = (order: LoadedResource<ServiceOrder>): OrderState =>
  isOk(order)
    ? order.value.orderStatus === SCHEMA.OrderDelivered
      ? "delivered"
      : "processing"
    : "none";

export function checkedInsurance(pointer: LoadedResource<CredentialPointer>): boolean {
  return (
    isOk(pointer) &&
    pointer.url.endsWith("/pointers/evidence-of-insurance") &&
    pointer.value.signatureVerified === true &&
    pointer.value.statusChecked === true
  );
}

interface BeforeOrders {
  creditOrder: OrderState;
  findings: LoadedResource<DeliveredDocument>["state"];
  intentRecorded: boolean;
}

interface BeforeDecision extends BeforeOrders {
  appraisalOrder: OrderState;
  titleOrder: OrderState;
  insuranceChecked: boolean;
}

/** Juniper waits for intent before ordering paid services. Other lenders may order at their own risk. */
export function orderHold(file: BeforeOrders): string | undefined {
  if (file.creditOrder !== "delivered" || file.findings !== "ok")
    return "Finish the credit check and file the underwriting findings first.";
  if (!file.intentRecorded) return "Wait for Alex’s intent to proceed after the Loan Estimate.";
  return undefined;
}

export function decisionHold(file: BeforeDecision): string | undefined {
  const hold = orderHold(file);
  if (hold) return hold;
  if (file.appraisalOrder !== "delivered") return "Wait for the appraisal and the outside checks.";
  if (file.titleOrder !== "delivered") return "Wait for the title commitment.";
  if (!file.insuranceChecked) return "Wait for verified evidence of insurance.";
  return undefined;
}

/** Re-read as the lender before sending any requests, including after Back or a tab switch. */
export async function requireProcessing(world: World, action: "order" | "decide"): Promise<void> {
  const lender = world.fetchAs("lender");
  const file = (path: string) => podUrl(world, "lender", `loans/${LOAN.loanNumber}/${path}`);
  const order = (name: string) => loadWrapped(lender, file(`orders/${name}`), ServiceOrder);
  const [credit, findings, estimate] = await Promise.all([
    order("credit-report"),
    loadWrapped(
      lender,
      file("records/underwriting-findings"),
      DeliveredDocument,
      podUrl(world, "aus", `casefiles/${LOAN.loanNumber}/findings`),
    ),
    loadWrapped(lender, file("records/loan-estimate"), LoanEstimate),
  ]);
  const before = {
    creditOrder: orderState(credit),
    findings: findings.state,
    intentRecorded:
      isOk(estimate) &&
      estimate.value.intentToProceedDate !== undefined &&
      (await statusOf(lender, podUrl(world, "lender", CONFIRMATIONS["loan-estimate"]))) === 200,
  };
  const hold = orderHold(before);
  if (hold) throw new Error(hold);
  if (action === "order") return;
  const [appraisal, title, insurance] = await Promise.all([
    order("appraisal"),
    order("title"),
    loadWrapped(lender, file("pointers/evidence-of-insurance"), CredentialPointer),
  ]);
  const reason = decisionHold({
    ...before,
    appraisalOrder: orderState(appraisal),
    titleOrder: orderState(title),
    insuranceChecked: checkedInsurance(insurance),
  });
  if (reason) throw new Error(reason);
}

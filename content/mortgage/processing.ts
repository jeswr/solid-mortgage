// AUTHORED-BY GPT-6.3 Astra
/** Juniper's processing policy. Both the desk and its actions check what the loan file contains. */
import {
  CredentialPointer,
  DeliveredDocument,
  LoanEstimate,
  SCHEMA,
  ServiceOrder,
} from "@mortgage/data-model";
import { LOAN } from "./facts.js";
import { isOk, type LoadedResource, loadWrapped } from "./reads.js";
import { podUrl, type World } from "./world.js";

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
    intentRecorded: isOk(estimate) && estimate.value.intentToProceedDate !== undefined,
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

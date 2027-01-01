// AUTHORED-BY Claude Opus 5.5
/**
 * What the wallet's screens read from the shown holder's pod (Alex's in the mortgage demo).
 * Every value shown on a screen comes from here: a request made as that holder through the
 * page's `World`, parsed with `@jeswr/fetch-rdf` and read with the `@mortgage/data-model`
 * wrappers. Nothing is a hard-coded copy of pod data.
 *
 * Credentials, requests and grants are the mortgage demo's (content/mortgage), which are Alex's
 * by construction; for any other holder those readers return nothing, and a demo with another
 * holder adds its own screens under src/sections/<demo>/.
 */

import { AUTOPAY } from "@mortgage/content/mortgage/facts";
import {
  GRANT_CODES,
  type GrantRecord,
  grantRecords,
  isLimitedUse,
  membersOf,
  stopSharing,
  termEnded,
} from "@mortgage/content/mortgage/grants";
import type { CredentialName } from "@mortgage/content/mortgage/journey";
import { MORTGAGE_HOLDER } from "@mortgage/content/mortgage/mount";
import {
  PodRequestError,
  podUrl,
  readDataset,
  remove,
  webid,
} from "@mortgage/content/mortgage/world";
import { receipts } from "@mortgage/content/reusable-kyc/decisions";
import { GRANT_CODE as ONE_TIME_IDENTITY } from "@mortgage/content/reusable-kyc/facts";
import {
  AccessRequest,
  AssetCredential,
  ConsentReceipt,
  type CredentialResource,
  CreditScoreCredential,
  DCTERMS,
  EmploymentIncomeCredential,
  EvidenceOfInsuranceCredential,
  IdentityCredential,
  type MortgageResourceKind,
  ODRL,
  PaymentMandate,
  SCHEMA,
  TitleCommitmentCredential,
} from "@mortgage/data-model";
import { declinedRequest } from "@mortgage/demo-kit/decision";
import { wasDeclined } from "@mortgage/demo-kit/declined";
import type { PodOwner } from "@mortgage/demo-kit/registry";
import type { DatasetCore } from "@rdfjs/types";
import {
  LiteralAs,
  NamedNodeAs,
  NamedNodeFrom,
  OptionalFrom,
  SetFrom,
  TermAs,
  TermFrom,
  TermWrapper,
} from "@rdfjs/wrapper";
import { DataFactory } from "n3";
import { labelOfPath, listOf, usd } from "./explain.ts";
import { isPaper, readPaper } from "./papers.ts";
import type { WalletWorld as World } from "./runtime.tsx";

/** The root of the shown holder's pod. */
export const holderRoot = (world: World) => podUrl(world, world.holder);
const holderUrl = (world: World, path: string) => podUrl(world, world.holder, path);
const pathOf = (world: World, url: string) => url.slice(holderRoot(world).length);
const fetcher = (world: World) => world.fetchAs(world.holder);
/** The mortgage demo's records (credentials, requests, grants) live in its holder's pod only. */
const isMortgageHolder = (world: World) => world.holder === MORTGAGE_HOLDER.id;

/** A container's members; none when the holder's pod has no such container yet. */
async function membersIfAny(world: World, container: string): Promise<string[]> {
  try {
    return await membersOf(fetcher(world), container);
  } catch (error) {
    if (error instanceof PodRequestError && error.status === 404) return [];
    throw error;
  }
}

// --- Home --------------------------------------------------------------------------------------

export interface Drawer {
  readonly path: string;
  readonly label: string;
  /** Resources in the drawer, counting the members of its sub-containers. */
  readonly count: number;
  /** What is in the drawer itself, not in its sub-containers. */
  readonly items: readonly DrawerItem[];
  readonly subfolders: readonly {
    path: string;
    label: string;
    count: number;
    items: readonly DrawerItem[];
  }[];
}

export interface DrawerItem {
  readonly path: string;
  readonly label: string;
  /** The wallet's page for it, if it has one. */
  readonly href: string | undefined;
}

/** The signed records with a page under Documents, by path (content/mortgage/journey.ts). */
const SIGNED: Readonly<Record<string, CredentialName>> = {
  "credentials/assets": "assets",
  "credentials/credit-summary": "credit-summary",
  "credentials/employment-income": "employment-income",
  "identity/identity-credential": "identity",
  "insurance/evidence-of-insurance": "evidence-of-insurance",
};

/** Where in the wallet a document is read: its signed-record page, or its page as a paper. */
function pageOf(path: string): string | undefined {
  if (isPaper(path)) return `/papers/${path}`;
  const name = SIGNED[path];
  return name === undefined ? undefined : `/documents/${name}`;
}

/** The pod's top-level containers and how many documents each holds. */
export async function readDrawers(world: World): Promise<Drawer[]> {
  const alex = fetcher(world);
  const drawers: Drawer[] = [];
  for (const url of await membersOf(alex, holderRoot(world))) {
    if (!url.endsWith("/")) continue;
    const members = await membersOf(alex, url);
    const itemOf = (member: string): DrawerItem => {
      const path = pathOf(world, member);
      return { href: pageOf(path), label: labelOfPath(path), path };
    };
    const items: DrawerItem[] = [];
    const subfolders = [];
    let count = 0;
    for (const member of members) {
      if (!member.endsWith("/")) {
        count += 1;
        items.push(itemOf(member));
        continue;
      }
      const inner: string[] = [];
      await walk(world, member, inner);
      count += inner.length;
      const path = pathOf(world, member);
      subfolders.push({
        count: inner.length,
        items: inner.map(itemOf),
        label: labelOfPath(path),
        path,
      });
    }
    const path = pathOf(world, url);
    drawers.push({ count, items, label: labelOfPath(path), path, subfolders });
  }
  return drawers;
}

// --- Documents (credentials) -------------------------------------------------------------------

type CredentialCtor = new (
  term: string,
  dataset: DatasetCore,
  factory: typeof DataFactory,
) => CredentialResource;

const CREDENTIAL_CLASSES: Partial<Record<MortgageResourceKind, CredentialCtor>> = {
  "asset-credential": AssetCredential,
  "credit-score-credential": CreditScoreCredential,
  "employment-income-credential": EmploymentIncomeCredential,
  "evidence-of-insurance-credential": EvidenceOfInsuranceCredential,
  "identity-credential": IdentityCredential,
  "title-commitment-credential": TitleCommitmentCredential,
};

export interface CredentialCard {
  readonly name: CredentialName;
  readonly url: string;
  readonly path: string;
  readonly label: string;
  readonly kind: MortgageResourceKind;
  readonly issuer: string;
  /** The issuer the journey expects for this credential: the one checked at source. */
  readonly expectedIssuer: PodOwner;
  readonly validFrom: Date;
  readonly validUntil: Date | undefined;
  /** A replacement insurance certificate need not start on the policy's first day. */
  readonly coverage?: { start: Date; end: Date };
  /** The status list the issuer publishes this credential's revocation bit in, if named. */
  readonly statusList: string | undefined;
  /** What the credential says, in a line, for the holder's own eyes. */
  readonly summary: string;
}

const CRED_STATUS = "https://www.w3.org/2018/credentials#credentialStatus";
const STATUS_LIST_CREDENTIAL = "https://www.w3.org/ns/credentials/status#statusListCredential";

/** A `credentialStatus` entry: the suite's issuers write it as a blank node (vc-kit status.ts). */
class StatusEntry extends TermWrapper {
  get statusList(): string | undefined {
    return OptionalFrom.subjectPredicate(this, STATUS_LIST_CREDENTIAL, NamedNodeAs.string);
  }
}

/** The credential node, read only for its status entries (named or blank). */
class StatusHolder extends TermWrapper {
  get entries(): Set<StatusEntry> {
    return SetFrom.subjectPredicate(
      this,
      CRED_STATUS,
      TermAs.instance(StatusEntry),
      TermFrom.instance,
    );
  }
}

function statusListOf(url: string, dataset: DatasetCore): string | undefined {
  for (const entry of new StatusHolder(url, dataset, DataFactory).entries) {
    const list = entry.statusList;
    if (list !== undefined) return list;
  }
  return undefined;
}

const day = (date: Date) => date.toISOString().slice(0, 10);

function summaryOf(credential: CredentialResource): string {
  try {
    if (credential instanceof EmploymentIncomeCredential) {
      const subject = credential.credentialSubject;
      return `${subject.jobTitle}, ${usd(subject.monthlyGrossIncomeUsd)} a month before tax`;
    }
    if (credential instanceof CreditScoreCredential) {
      const subject = credential.credentialSubject;
      return `Credit score ${subject.creditScoreValue}, debt payments ${usd(subject.totalMonthlyDebtUsd)} a month`;
    }
    if (credential instanceof AssetCredential) {
      const accounts = [...credential.credentialSubject.accounts];
      const line = listOf(
        accounts
          .map(
            (account) =>
              `account ending ${account.accountLast4}: ${usd(account.accountAmount.amountValue)}`,
          )
          .sort(),
      );
      return line.charAt(0).toUpperCase() + line.slice(1);
    }
    if (credential instanceof IdentityCredential) {
      const subject = credential.credentialSubject;
      return `${subject.name}, tax ID ending ${subject.taxIdLast4}`;
    }
    if (credential instanceof EvidenceOfInsuranceCredential) {
      const subject = credential.credentialSubject;
      return `Policy ${subject.policyNumber}, dwelling cover ${usd(subject.dwellingCoverageUsd)}`;
    }
    if (credential instanceof TitleCommitmentCredential) {
      return `Commitment ${credential.credentialSubject.commitmentNumber}`;
    }
  } catch {
    // A claim the wrapper cannot read is left out of the one-line summary, not invented.
  }
  return "";
}

/** List the actual deliveries without opening every paper on the Documents screen. */
export async function readMortgagePapers(world: World) {
  if (!isMortgageHolder(world)) return [];
  const folders = ["mortgage/juniper/", "mortgage/closing/", "mortgage/closing/signed/"];
  const entries = await Promise.all(
    folders.map((folder) => membersIfAny(world, holderUrl(world, folder))),
  );
  const present = new Set(entries.flat().map((url) => pathOf(world, url)));
  return [
    "mortgage/juniper/loan-estimate",
    "mortgage/juniper/closing-disclosure",
    "mortgage/closing/signed/promissory-note",
    "mortgage/closing/signed/warranty-deed",
    "mortgage/closing/signed/mortgage",
    "mortgage/closing/settlement-statement",
    "mortgage/closing/recording-receipt",
  ].filter((path) => present.has(path) && isPaper(path));
}

/** The credentials the journey puts in Alex's pod that are there now. */
export async function readCredentials(world: World): Promise<CredentialCard[]> {
  if (!isMortgageHolder(world)) return [];
  const alex = fetcher(world);
  // Loaded at the point of use: the journey module brings the signing library.
  const { CREDENTIALS } = await import("@mortgage/content/mortgage/journey");
  const cards: CredentialCard[] = [];
  for (const [name, entry] of Object.entries(CREDENTIALS) as [
    CredentialName,
    (typeof CREDENTIALS)[CredentialName],
  ][]) {
    const url = holderUrl(world, entry.path);
    let dataset: DatasetCore;
    try {
      dataset = await readDataset(alex, url);
    } catch (error) {
      if (error instanceof PodRequestError && error.status === 404) continue;
      throw error;
    }
    const Ctor = CREDENTIAL_CLASSES[entry.kind];
    if (Ctor === undefined) continue;
    const credential = new Ctor(url, dataset, DataFactory);
    cards.push({
      expectedIssuer: entry.issuer,
      issuer: credential.issuer,
      kind: entry.kind,
      label: labelOfPath(entry.path),
      name,
      path: entry.path,
      statusList: statusListOf(url, dataset),
      summary: summaryOf(credential),
      url,
      ...(credential instanceof EvidenceOfInsuranceCredential
        ? {
            coverage: {
              start: credential.credentialSubject.policyStart,
              end: credential.credentialSubject.policyEnd,
            },
          }
        : {}),
      validFrom: credential.validFrom,
      validUntil: credential.validUntil,
    });
  }
  return cards;
}

export { day as isoDay };

// --- Requests ----------------------------------------------------------------------------------

export interface RequestItem {
  readonly url: string;
  readonly request: AccessRequest;
  /** A recorded agreement or an earlier one-time answer names this request. */
  readonly answered: boolean;
  readonly active: boolean;
  /** The approval was filed, but the requesting app still has work to finish. */
  readonly incomplete?: boolean;
}

/** Called in the wallet's grant queue, on a refusal and after a reload. The
 * stored URL only identifies an item in Alex’s actual inbox. Never fetch or
 * delete a URL supplied by browser storage. Keep the source of any agreement. */
export async function finishDeclines(world: World, item?: RequestItem): Promise<void> {
  if (!isMortgageHolder(world)) return;
  const codes = GRANT_CODES.filter(wasDeclined);
  if (!codes.length) return;
  const records = await stopSharing(world, codes);
  if (!codes.some(declinedRequest)) return;
  const inbox = item ? [item] : await readRequests(world);
  for (const { request, url } of inbox) {
    if (
      declinedRequest(request.grantCode) === url &&
      !records.some((grant) => grant.agreement.sourceIri === url)
    )
      await remove(fetcher(world), url);
  }
}

/** The access requests in Alex's inbox, newest first, each marked answered or not. */
export async function readRequests(
  world: World,
  handoff?: { readonly code: string; readonly deliveries: readonly string[] },
): Promise<RequestItem[]> {
  if (!isMortgageHolder(world)) return [];
  const alex = fetcher(world);
  const records = await grantRecords(world);
  const answers = new Map(records.map((record) => [record.agreement.sourceIri, record]));
  const items: RequestItem[] = [];
  let earlierAnswers: Set<string> | undefined;
  for (const url of await membersOf(alex, holderUrl(world, "inbox/"))) {
    if (url.endsWith("/")) continue;
    const dataset = await readDataset(alex, url);
    const request = new AccessRequest(url, dataset, DataFactory);
    // The inbox takes appends from anyone signed in: only well-formed requests are shown.
    if (!request.typeIris.has(ODRL.Request)) continue;
    try {
      void request.grantCode;
      void request.assigneeIri;
      void request.permissions;
    } catch {
      continue;
    }
    // A replacement agreement names only the new request. Keep earlier answers in history.
    if (request.grantCode === ONE_TIME_IDENTITY && !earlierAnswers) {
      const [, ...earlier] = await receipts(world);
      earlierAnswers = new Set(earlier.map((answer) => answer.request));
    }
    const answer = answers.get(url);
    const active = answer?.state === "active" && answer.code === request.grantCode;
    let incomplete = false;
    if (active && handoff?.code === request.grantCode) {
      for (const path of handoff.deliveries) {
        if ((await alex(holderUrl(world, path), { method: "HEAD" })).status === 404) {
          incomplete = true;
          break;
        }
      }
    }
    const answered = answer !== undefined || earlierAnswers?.has(url) === true;
    items.push({ active, answered, incomplete, request, url });
  }
  return items.sort((a, b) => safeTime(b.request) - safeTime(a.request));
}

function safeTime(request: AccessRequest): number {
  try {
    return request.issued.getTime();
  } catch {
    return 0;
  }
}

/** One request by URL, read as the holder. Refuses a URL outside the holder's inbox. */
export async function readRequest(world: World, url: string): Promise<RequestItem> {
  const inbox = holderUrl(world, "inbox/");
  if (!url.startsWith(inbox) || url.length === inbox.length || url.includes("..")) {
    throw new Error("That is not a request in your inbox.");
  }
  const all = await readRequests(world);
  const found = all.find((item) => item.url === url);
  if (found === undefined) throw new Error("That request is no longer in your inbox.");
  return found;
}

// --- Sharing and activity ----------------------------------------------------------------------

/** Only the original, still-current terms of a withdrawn request can be reconsidered. */
export async function readWithdrawal(world: World, url: string): Promise<RequestItem | null> {
  const item = await readRequest(world, url);
  if (!item.answered || isLimitedUse(item.request)) return null;
  const record = (await grantRecords(world)).find((grant) => grant.agreement.sourceIri === url);
  if (record?.state !== "revoked" || record.code !== item.request.grantCode) return null;
  return (await termEnded(world, item.request)) ? null : item;
}

/** Access to a payment instruction is distinct from the existence of that instruction. */
export async function readAutopay(world: World): Promise<PaymentMandate | null> {
  if (!isMortgageHolder(world)) return null;
  const url = holderUrl(world, AUTOPAY.path);
  try {
    return new PaymentMandate(url, await readDataset(fetcher(world), url), DataFactory);
  } catch (error) {
    if (error instanceof PodRequestError && error.status === 404) return null;
    throw error;
  }
}

export interface ReceiptItem {
  readonly url: string;
  readonly receipt: ConsentReceipt;
}

/** Every consent record in `consents/`, newest first. */
export async function readReceipts(world: World): Promise<ReceiptItem[]> {
  const alex = fetcher(world);
  const items: ReceiptItem[] = [];
  for (const url of await membersIfAny(world, holderUrl(world, "consents/"))) {
    if (url.endsWith("/")) continue;
    items.push({
      receipt: new ConsentReceipt(url, await readDataset(alex, url), DataFactory),
      url,
    });
  }
  return items.sort((a, b) => b.receipt.issued.getTime() - a.receipt.issued.getTime());
}

export interface GrantItem {
  readonly record: GrantRecord;
  /** The consent records of this grant, oldest first. */
  readonly history: readonly ReceiptItem[];
}

/** The grants on record with their consent history (state from `grantRecords`). */
export async function readGrants(world: World): Promise<GrantItem[]> {
  if (!isMortgageHolder(world)) return [];
  const records = await grantRecords(world);
  const receipts = await readReceipts(world);
  return records.map((record) => ({
    history: receipts
      .filter((item) => item.receipt.policyIri === record.policy)
      .sort((a, b) => a.receipt.issued.getTime() - b.receipt.issued.getTime()),
    record,
  }));
}

// --- Inbox (documents delivered) ---------------------------------------------------------------

/** The fields every delivered document shares: a name, an author, a date, maybe a summary. */
class DeliveredNode extends TermWrapper {
  get name(): string | undefined {
    return OptionalFrom.subjectPredicate(this, SCHEMA.name, LiteralAs.string);
  }
  get description(): string | undefined {
    return (
      OptionalFrom.subjectPredicate(this, SCHEMA.description, LiteralAs.string) ??
      OptionalFrom.subjectPredicate(this, DCTERMS.description, LiteralAs.string)
    );
  }
  get creator(): string | undefined {
    return OptionalFrom.subjectPredicate(this, DCTERMS.creator, NamedNodeAs.string);
  }
  get issued(): Date | undefined {
    return OptionalFrom.subjectPredicate(this, DCTERMS.issued, LiteralAs.date);
  }
  get types(): Set<string> {
    return SetFrom.subjectPredicate(
      this,
      "http://www.w3.org/1999/02/22-rdf-syntax-ns#type",
      NamedNodeAs.string,
      NamedNodeFrom.string,
    );
  }
}

export interface DeliveredItem {
  readonly url: string;
  readonly path: string;
  readonly name: string;
  readonly description: string | undefined;
  readonly from: string | undefined;
  readonly issued: Date | undefined;
  /** The wallet's page for it, if it has one. */
  readonly href: string | undefined;
}

/** The drawers organisations deliver documents into. */
export const DELIVERY_DRAWERS = [
  "mortgage/juniper/",
  "mortgage/closing/",
  "mortgage/servicing/",
] as const;

async function walk(world: World, container: string, out: string[]): Promise<void> {
  for (const member of await membersOf(fetcher(world), container)) {
    if (member.endsWith("/")) await walk(world, member, out);
    else out.push(member);
  }
}

/** Documents organisations have written into Alex's pod, newest first. */
export async function readDelivered(world: World): Promise<DeliveredItem[]> {
  const urls: string[] = [];
  for (const drawer of DELIVERY_DRAWERS) {
    try {
      await walk(world, holderUrl(world, drawer), urls);
    } catch (error) {
      if (error instanceof PodRequestError && error.status === 404) continue;
      throw error;
    }
  }
  const items: DeliveredItem[] = [];
  for (const url of urls) {
    const path = pathOf(world, url);
    if (isPaper(path)) {
      const paper = await readPaper(world, path);
      items.push({
        description: paper.note,
        from: paper.from,
        href: pageOf(path),
        issued: paper.issued,
        name: paper.title,
        path,
        url,
      });
      continue;
    }
    const node = new DeliveredNode(url, await readDataset(fetcher(world), url), DataFactory);
    let issued: Date | undefined;
    try {
      issued = node.issued;
    } catch {
      issued = undefined;
    }
    items.push({
      description: node.description,
      from: node.creator,
      href: undefined,
      issued,
      name: node.name ?? labelOfPath(path),
      path,
      url,
    });
  }
  return items.sort((a, b) => (b.issued?.getTime() ?? 0) - (a.issued?.getTime() ?? 0));
}

/** The shown holder's own WebID in this world. */
export const holderWebid = (world: World) => webid(world, world.holder);

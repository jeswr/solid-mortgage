// AUTHORED-BY Claude Opus 5.5
/**
 * The six standing grants of flows.md section 2 (H1 to H6). Each lets one organisation read
 * `profile/address` for one purpose, "keep my address current", until Alex withdraws it. The
 * state's grant (H1) also covers the evidence (the recording receipt from closing) and lets it
 * replace the licence credential it issues.
 *
 * A grant is written exactly as the mortgage writes one (`../mortgage/grants.ts`): an ODRL
 * agreement in `policies/`, a DPV consent record in `consents/`, and the ACL documents recomputed
 * from every agreement on record. The wallet then tells each organisation, by appending a copy of
 * its agreement to the organisation's inbox; the organisation's back office subscribes to the
 * address from there.
 */

import {
  AccessAgreement,
  type AccessModeName,
  buildAccessAgreement,
  DPV,
  permissionInits,
} from "@mortgage/data-model";
import type { OrgSlug, PodOwner } from "@mortgage/demo-kit/registry";
import { DataFactory } from "n3";
import { locked } from "../mortgage/grant-lock.js";
import {
  endGrant,
  type GrantRecord,
  grantRecords,
  notYetInForce,
  syncAcls,
  writeConsent,
} from "../mortgage/grants.js";
import {
  at,
  podUrl,
  postResource,
  putResource,
  readDataset,
  type World,
  webid,
} from "../mortgage/world.js";
import { ORGS } from "../orgs.js";

export const HOLDER_CODES = ["H1", "H2", "H3", "H4", "H5", "H6"] as const;
export type HolderCode = (typeof HOLDER_CODES)[number];

/** The organisations that keep Alex's address, in the order of flows.md section 2. */
export const HOLDERS = ["state", "county", "bank", "insurer", "payroll", "servicer"] as const;
export type Holder = (typeof HOLDERS)[number];

export const ADDRESS_PATH = "profile/address";
export const ADDRESS_PRODUCT_PATH = "profile/address.dprod";
export const RECEIPT_PATH = "mortgage/closing/recording-receipt";
export const LICENCE_PATH = "identity/driver-licence";

/** The purpose of every H grant, in Alex's words. */
export const PURPOSE_TEXT = "Keep my address current";
export const PURPOSE = DPV.ServiceProvision;
export const UNTIL_LABEL = "Until withdrawn";

export interface HolderGrant {
  readonly code: HolderCode;
  readonly to: Holder;
  /** The organisation's own words for why it keeps the address. */
  readonly use: string;
  /** What it may do besides reading the address: said wherever Alex approves or reviews it. */
  readonly also?: string;
  readonly permissions: readonly { paths: readonly string[]; modes: readonly AccessModeName[] }[];
}

export const HOLDER_GRANTS: Readonly<Record<HolderCode, HolderGrant>> = Object.freeze({
  H1: {
    also: "Also reads your deed receipt, to check the address, and replaces your licence",
    code: "H1",
    permissions: [
      { modes: ["Read"], paths: [ADDRESS_PATH, RECEIPT_PATH] },
      { modes: ["Write"], paths: [LICENCE_PATH] },
    ],
    to: "state",
    use: "Driver's licence and state tax records",
  },
  H2: {
    code: "H2",
    permissions: [{ modes: ["Read"], paths: [ADDRESS_PATH] }],
    to: "county",
    use: "Property tax bills",
  },
  H3: {
    code: "H3",
    permissions: [{ modes: ["Read"], paths: [ADDRESS_PATH] }],
    to: "bank",
    use: "Statements and cards",
  },
  H4: {
    code: "H4",
    permissions: [{ modes: ["Read"], paths: [ADDRESS_PATH] }],
    to: "insurer",
    use: "Car policy: where the car is kept",
  },
  H5: {
    code: "H5",
    permissions: [{ modes: ["Read"], paths: [ADDRESS_PATH] }],
    to: "payroll",
    use: "Tax forms and pay stubs",
  },
  H6: {
    code: "H6",
    permissions: [{ modes: ["Read"], paths: [ADDRESS_PATH] }],
    to: "servicer",
    use: "Escrow and mortgage statements",
  },
});

export function codeOf(holder: Holder): HolderCode {
  const code = HOLDER_CODES.find((candidate) => HOLDER_GRANTS[candidate].to === holder);
  if (code === undefined) throw new Error(`no grant for ${holder}`);
  return code;
}

export function isHolder(value: string): value is Holder {
  return (HOLDERS as readonly string[]).includes(value);
}

export function isHolderCode(value: string): value is HolderCode {
  return (HOLDER_CODES as readonly string[]).includes(value);
}

const alexUrl = (world: Pick<World, "podOrigin">, path = "") => podUrl(world, "alex", path);

export function holderPolicyUrl(world: Pick<World, "podOrigin">, code: HolderCode): string {
  return alexUrl(world, `policies/${code.toLowerCase()}`);
}

export function addressUrl(world: Pick<World, "podOrigin">): string {
  return alexUrl(world, ADDRESS_PATH);
}

/** A moment of the story: the day and "HH:MM" that the journey's functions take. */
export interface Moment {
  readonly world: World;
  readonly time: string;
}

/**
 * `time` on the world's day, or `minutes` after the latest of `earlier` when it is before that. The
 * journey's times of day are fixed, and a visitor may do its steps in another order: what happens
 * next must never be dated before what it follows.
 */
export function following(
  world: World,
  time: string,
  minutes: number,
  ...earlier: readonly (Date | undefined)[]
): Moment {
  const latest = Math.max(...earlier.map((date) => date?.getTime() ?? 0));
  if (at(world, time).getTime() >= latest) return { time, world };
  const moment = new Date(latest + minutes * 60_000);
  return {
    time: moment.toISOString().slice(11, 16),
    world: { ...world, day: world.calendar.dayOf(moment) },
  };
}

/** The inbox slug of the wallet's notice to a holder. */
export const NOTICE_SLUG_PREFIX = "address-grant-";

/** Is this inbox path one of the wallet's grant notices? */
export function isGrantNotice(path: string): boolean {
  const name = path.split("?")[0]?.split("/").filter(Boolean).at(-1) ?? "";
  return name.startsWith(NOTICE_SLUG_PREFIX);
}

/** The H grants on record, with the state each one's latest consent record gives it. */
export async function holderGrants(world: World): Promise<GrantRecord[]> {
  return (await grantRecords(world)).filter((record) => isHolderCode(record.code));
}

export interface HolderApproval {
  readonly code: HolderCode;
  readonly policy: string;
  /** Where the copy of the agreement landed in the organisation's inbox. */
  readonly notice: string;
}

/**
 * Alex approves "who should know" for `holders`: one agreement and one consent record each, one
 * ACL recomputation for all of them, then one notice per organisation. Grants already active are
 * left as they are.
 */
export const approveHolders = locked(async function approveHolders(
  world: World,
  holders: readonly Holder[],
  time: string = "10:20",
): Promise<{ approvals: HolderApproval[]; acls: string[] }> {
  const alex = world.fetchAs("alex");
  const before = await grantRecords(world);
  const added: { code: HolderCode; policy: string; agreement: AccessAgreement }[] = [];
  const again: string[] = [];
  for (const holder of holders) {
    const code = codeOf(holder);
    const spec = HOLDER_GRANTS[code];
    const policy = holderPolicyUrl(world, code);
    if (before.some((record) => record.policy === policy && record.state === "active")) {
      // Approved before, but its ACL write may not have finished: written again below.
      again.push(policy);
      continue;
    }
    await putResource(
      alex,
      buildAccessAgreement({
        assignee: webid(world, holder),
        assigner: webid(world, "alex"),
        description: `${PURPOSE_TEXT}: ${spec.use.toLowerCase()}`,
        grantCode: code,
        iri: policy,
        issued: at(world, time),
        name: `${ORGS[holder].organisation} keeps my address current`,
        permissions: spec.permissions.map((permission) => ({
          assignee: webid(world, holder),
          modes: permission.modes,
          purpose: PURPOSE,
          targets: permission.paths.map((path) => alexUrl(world, path)),
        })),
      }),
    );
    const agreement = new AccessAgreement(policy, await readDataset(alex, policy), DataFactory);
    // Shared again after a withdrawal: the new record must be the later one, or the grant stays ended.
    const since = before.find((record) => record.policy === policy)?.since;
    await writeConsent(
      world,
      { agreement, code, policy, ...(since === undefined ? {} : { since }) },
      DPV.ConsentGiven,
      "given",
      time,
    );
    added.push({ agreement, code, policy });
  }
  const acls = await syncAcls(world, notYetInForce(before, again), await grantRecords(world));
  const approvals: HolderApproval[] = [];
  for (const { agreement, code, policy } of added) {
    approvals.push({ code, notice: await tell(world, code, agreement), policy });
  }
  return { acls, approvals };
});

/** Alex's wallet tells an organisation of its permission: a copy of the agreement in its inbox. */
function tell(world: World, code: HolderCode, agreement: AccessAgreement): Promise<string> {
  return postResource(
    world.fetchAs("alex"),
    podUrl(world, HOLDER_GRANTS[code].to, "inbox/"),
    `${NOTICE_SLUG_PREFIX}${code.toLowerCase()}`,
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
        source: holderPolicyUrl(world, code),
      }),
  );
}

/** Tell `holder` again: the page closed after Alex approved it and before it was told. */
export async function tellHolder(world: World, holder: Holder): Promise<string> {
  const code = codeOf(holder);
  const policy = holderPolicyUrl(world, code);
  const dataset = await readDataset(world.fetchAs("alex"), policy);
  return tell(world, code, new AccessAgreement(policy, dataset, DataFactory));
}

/** Alex withdraws one organisation's grant: a "withdrawn" consent record and the ACL change. */
export function withdrawHolder(world: World, holder: Holder, time = "16:40"): Promise<string[]> {
  return endGrant(world, codeOf(holder), DPV.ConsentWithdrawn, "withdrawn", time);
}

/** The organisation reads the copy of its agreement from its own inbox. */
export async function readNotice(
  world: World,
  holder: Holder,
  url: string,
): Promise<AccessAgreement> {
  return new AccessAgreement(url, await readDataset(world.fetchAs(holder), url), DataFactory);
}

/** The org slug a holder acts as (the six holders act as themselves). */
export function holderOrg(holder: Holder): OrgSlug {
  return holder;
}

export type { PodOwner };

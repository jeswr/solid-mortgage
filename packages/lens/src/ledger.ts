// AUTHORED-BY Claude Opus 5.5
/**
 * The access log's page, "journey ledger" in the code (design.md §c.5): a matrix, a totals strip and a timeline, every number
 * computed from the entries the Lens received. The definitions are in README.md and are the
 * contract the end-to-end test recomputes independently.
 */
import { isHolderId } from "@mortgage/demo-kit/registry";
import {
  type GrantState,
  isDenied,
  isOk,
  isPod,
  type LensModel,
  type OrgNode,
  type Received,
} from "./model.js";
import { drawerPathOf, isAclPath, nodeOf, podRelative } from "./paths.js";
import type { TimelineStep } from "./types.js";

export interface LedgerCell {
  reads: number;
  writes: number;
  denied: number;
  state: GrantState | "never";
}

export interface LedgerRow {
  drawer: string;
  drawerPath: string;
  path: string;
  label: string;
  cells: LedgerCell[];
}

export interface CredentialUse {
  path: string;
  label: string;
  issuer: string;
  /** Successful reads of the credential by organisations other than the one that wrote it. */
  reuses: number;
}

export interface LedgerTotals {
  organisations: number;
  /** One per organisation (or person) given access, by how its access stands. */
  grants: { active: number; expired: number; revoked: number };
  /** One per agreement: an organisation may have several, each with an end of its own. */
  permissions: { active: number; expired: number; revoked: number };
  /** Every signing counts: a record signed again to replace the last one is another. */
  credentialsIssued: number;
  credentials: CredentialUse[];
  documentsDelivered: number;
  denied: number;
  uploads: number;
}

/** What the tour's last card counts. */
export interface EndFacts {
  organisations: number;
  /** Organisations, and other people, that opened a record in the holder's vault. */
  openedBy: { organisations: number; people: number };
  /** Different records they opened: reading one again, or listing a folder, adds none. */
  opened: number;
  /** Requests to the holder's vault that it refused. */
  refused: number;
}

export function endFacts(model: LensModel): EndFacts {
  const readers = new Set<string>();
  const records = new Set<string>();
  let refused = 0;
  for (const { entry } of model.received) {
    if (!isPod(entry) || entry.pod !== model.holder || isAclPath(entry.path)) continue;
    const reader = nodeOf(model.registry, entry.actor.org);
    if (reader === model.holder) continue;
    if (isDenied(entry)) refused++;
    else if (entry.kind === "read" && isOk(entry.status) && !entry.path.endsWith("/")) {
      readers.add(reader);
      records.add(podRelative(entry.path));
    }
  }
  const people = [...readers].filter((r) => isHolderId(r)).length;
  return {
    opened: records.size,
    openedBy: { organisations: readers.size - people, people },
    organisations: computeTotals(model).organisations,
    refused,
  };
}

export interface TimelineGroup {
  chapter: string;
  steps: Array<{
    id: string;
    title: string;
    day?: number;
    podRequests: number;
    appNotes: number;
    clocks: string[];
  }>;
}

export interface Ledger {
  columns: OrgNode[];
  rows: LedgerRow[];
  totals: LedgerTotals;
  timeline: TimelineGroup[];
}

export function computeTotals(model: LensModel): LedgerTotals {
  const grants = { active: 0, expired: 0, revoked: 0 };
  for (const g of model.grants()) grants[g.state]++;
  const permissions = { active: 0, expired: 0, revoked: 0 };
  const agreements = model.agreementStates();
  // Without agreements on record, what each party was given counts as one.
  for (const a of agreements.length > 0 ? agreements : model.grants()) permissions[a.state]++;

  const credentials = new Map<string, CredentialUse & { writer: string }>();
  const delivered = new Set<string>();
  const uploads = new Set<string>();
  let credentialsIssued = 0;
  let denied = 0;

  for (const rec of model.received) {
    const { entry } = rec;
    if (!isPod(entry)) continue;
    if (isDenied(entry)) {
      denied++;
      continue;
    }
    if (entry.pod !== model.holder || isAclPath(entry.path) || !isOk(entry.status)) continue;
    if (entry.kind !== "write") continue;
    const path = podRelative(entry.path);
    const writer = nodeOf(model.registry, entry.actor.org);
    if (entry.resource?.credential) {
      credentialsIssued++;
      if (!credentials.has(path)) {
        const issuerOrg = model.orgOfAgent(entry.resource.credential.issuer);
        credentials.set(path, {
          path,
          label: entry.resource.label,
          issuer: issuerOrg ? model.nameOf(issuerOrg) : entry.resource.credential.issuer,
          reuses: 0,
          writer,
        });
      }
      continue;
    }
    if (model.isRecordDrawer(path)) continue;
    if (model.isSetUp(rec)) continue;
    if (writer === model.holder) uploads.add(path);
    else delivered.add(path);
  }

  for (const { entry } of model.received) {
    if (!isPod(entry) || entry.pod !== model.holder || entry.kind !== "read") continue;
    if (!isOk(entry.status) || isDenied(entry)) continue;
    const c = credentials.get(podRelative(entry.path));
    const reader = nodeOf(model.registry, entry.actor.org);
    if (c && reader !== model.holder && reader !== c.writer) c.reuses++;
  }

  return {
    // A person who takes part (a carer, say) is on the map, and is not an organisation.
    organisations: model.orgs().filter((o) => !isHolderId(o.key)).length,
    grants,
    permissions,
    credentialsIssued,
    credentials: [...credentials.values()].map(({ writer: _w, ...rest }) => rest),
    documentsDelivered: delivered.size,
    denied,
    uploads: uploads.size,
  };
}

export function computeLedger(model: LensModel, steps: TimelineStep[] = []): Ledger {
  const columns = model.orgs();
  const index = new Map(columns.map((c, i) => [c.key, i]));
  const rows = new Map<string, LedgerRow>();
  const drawerOrder = new Map(model.drawers().map((d, i) => [d.path, i]));

  for (const { entry } of model.received) {
    if (!isPod(entry) || entry.pod !== model.holder || isAclPath(entry.path)) continue;
    // Looking for a record that is not there makes no row.
    if (!isDenied(entry) && !isOk(entry.status)) continue;
    const path = podRelative(entry.path);
    const dp = drawerPathOf(path);
    let row = rows.get(path);
    if (!row) {
      const drawer = model.drawer(dp);
      row = {
        drawer: drawer?.label ?? dp,
        drawerPath: dp,
        path,
        label: model.labelOf(path),
        cells: columns.map((c) => ({
          reads: 0,
          writes: 0,
          denied: 0,
          state: model.resourceState(c.key, path),
        })),
      };
      rows.set(path, row);
    }
    const col = index.get(nodeOf(model.registry, entry.actor.org));
    if (col === undefined) continue;
    const cell = row.cells[col];
    if (!cell) continue;
    if (isDenied(entry)) cell.denied++;
    else if (entry.kind === "read") cell.reads++;
    else if (entry.kind === "write" || entry.kind === "delete") cell.writes++;
  }

  // What only the holder touched comes after what others did or may still do.
  const untouched = (row: LedgerRow) =>
    row.cells.every((c) => c.reads + c.writes + c.denied === 0 && c.state === "never");
  const sorted = [...rows.values()]
    // A folder that only the holder opened is not a record anyone else could have seen.
    .filter((row) => !(row.path.endsWith("/") && untouched(row)))
    .sort(
      (a, b) =>
        (drawerOrder.get(a.drawerPath) ?? 999) - (drawerOrder.get(b.drawerPath) ?? 999) ||
        Number(untouched(a)) - Number(untouched(b)) ||
        a.path.localeCompare(b.path),
    );

  return { columns, rows: sorted, totals: computeTotals(model), timeline: timeline(model, steps) };
}

function timeline(model: LensModel, steps: TimelineStep[]): TimelineGroup[] {
  const groups: TimelineGroup[] = [];
  const known = new Set(steps.map((s) => s.id));
  const add = (
    chapter: string,
    id: string,
    title: string,
    day: number | undefined,
    entries: Received[],
  ) => {
    let group = groups[groups.length - 1];
    if (!group || group.chapter !== chapter) {
      group = { chapter, steps: [] };
      groups.push(group);
    }
    group.steps.push({
      id,
      title,
      ...(day === undefined ? {} : { day }),
      podRequests: entries.filter((r) => isPod(r.entry)).length,
      appNotes: entries.filter((r) => !isPod(r.entry)).length,
      clocks: entries.flatMap((r) =>
        !isPod(r.entry) && r.entry.kind === "clock" ? [r.entry.text] : [],
      ),
    });
  };
  for (const s of steps) add(s.chapter, s.id, s.title, s.day, model.entriesForStep(s.id));
  const loose = new Map<string, Received[]>();
  for (const r of model.received) {
    if (r.step !== undefined && known.has(r.step)) continue;
    const key = r.step ?? "";
    const entries = loose.get(key);
    if (entries) entries.push(r);
    else loose.set(key, [r]);
  }
  for (const [id, entries] of loose) {
    add(
      "Outside the guided steps",
      id,
      id === "" ? "Free play and background activity" : id,
      undefined,
      entries,
    );
  }
  return groups;
}

function csvCell(value: string | number): string {
  const s = String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** The matrix as CSV: one row per resource, one column per organisation ("R2 W1 D0"). */
export function ledgerCsv(ledger: Ledger): string {
  const head = ["Drawer", "Resource", "Path", ...ledger.columns.map((c) => c.name)];
  const lines = [head.map(csvCell).join(",")];
  for (const row of ledger.rows) {
    lines.push(
      [
        row.drawer,
        row.label,
        row.path,
        ...row.cells.map(
          (c) => `reads ${c.reads}; writes ${c.writes}; refused ${c.denied}; access ${c.state}`,
        ),
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return `${lines.join("\n")}\n`;
}

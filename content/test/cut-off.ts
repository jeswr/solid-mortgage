// AUTHORED-BY Claude Opus 5.6
/**
 * What a page reload leaves behind when it cuts a step off part-way, found by fault injection. A
 * reload stops the page and the back-office agents working in it at the same moment: some of the
 * step's writes landed and the rest never happen. Nothing says so; the step is simply done again.
 *
 * For each step of a demo's table (`../<demo>/steps.ts`), this cuts the step off before one of its
 * writes, starts again on what the vaults hold (a new host and new agents over the same storage,
 * as a new page has), does the step again, and expects no error and the very state an uninterrupted
 * run leaves: every resource and access rule, what is watched, and which one-time permissions are
 * open. The same vaults have the same future, so the later steps go as they always do.
 *
 * `CUT_OFF=all` cuts before every write of every step instead of the few the suite runs, and
 * `CUT_OFF=<step>` before every write of that one: up to a minute for a demo, for whoever changes a journey.
 */

import { createHash } from "node:crypto";
import type { LensEntry } from "@mortgage/demo-kit/contracts";
import type { PodOwner } from "@mortgage/demo-kit/registry";
import { Parser, type Quad, type Term } from "n3";
import { beforeAll, describe, expect, test, vi } from "vitest";
import type { PodHost, PodStorage } from "../../packages/pod-runtime/dist/node.js";
import { type KeyStore, memoryKeyStore } from "../mortgage/browser.js";
import type { World } from "../mortgage/world.js";
import { type DemoSteps, playStep } from "../steps.js";

/** What a harness starts on instead of new pods, and what stands between its requests and the host. */
export interface Resume {
  readonly keys: KeyStore;
  readonly storage: PodStorage;
  wrap(host: PodHost): PodHost;
}

/** What this needs of a demo's harness. */
export interface CutOffHarness {
  day: number;
  readonly host: PodHost;
  readonly errors?: unknown[];
  readonly runner?: { idle(): Promise<void>; stop(): void };
  world(day?: number): World;
}

/** In-memory storage that can be copied: a checkpoint to start many runs from. */
class Checkpoint implements PodStorage {
  private snapshots = new Map<string, Uint8Array>();
  private meta = new Map<string, unknown>();
  private log: LensEntry[] = [];

  copy(): Checkpoint {
    const next = new Checkpoint();
    next.takeFrom(this);
    return next;
  }
  takeFrom(other: Checkpoint): void {
    this.snapshots = new Map(other.snapshots);
    this.meta = structuredClone(other.meta);
    this.log = [...other.log];
  }
  async appendEvent(entry: LensEntry) {
    this.log.push(structuredClone(entry));
  }
  async claimLease(_name: string, holder: string, ttlMs: number, now: number) {
    return { expires: now + ttlMs, holder, term: 1 };
  }
  async clear() {
    this.snapshots.clear();
    this.meta.clear();
    this.log = [];
  }
  async clearEvents() {
    this.log = [];
  }
  async events() {
    return structuredClone(this.log);
  }
  async getMeta<T>(key: string) {
    return structuredClone(this.meta.get(key)) as T | undefined;
  }
  async getSnapshot(owner: string, kind: string) {
    return this.snapshots.get(`${kind}:${owner}`)?.slice();
  }
  async putMeta(key: string, value: unknown) {
    this.meta.set(key, structuredClone(value));
  }
  async putSnapshot(owner: string, kind: string, bytes: Uint8Array) {
    this.snapshots.set(`${kind}:${owner}`, bytes.slice());
  }
}

/**
 * Every write asked of the host, by page and agents alike, with the vaults as they stood when it was
 * asked. The host stores each write before it answers, so that is all a reload at that moment leaves.
 */
class Writes {
  readonly asked: string[] = [];
  readonly vaults: Checkpoint[] = [];
  constructor(private readonly storage: Checkpoint) {}

  wrap = (host: PodHost): PodHost => ({
    ...host,
    fetchAs: (identity, extra) => {
      const real = host.fetchAs(identity, extra);
      return (async (input: RequestInfo | URL, init?: RequestInit) => {
        const request = input instanceof Request ? input : undefined;
        const method = (init?.method ?? request?.method ?? "GET").toUpperCase();
        if (method !== "GET" && method !== "HEAD") {
          const { pathname } = new URL(request?.url ?? String(input));
          this.asked.push(`${method} ${pathname.replace("/pods/", "")}`.replace(RANDOM, "-*"));
          this.vaults.push(this.storage.copy());
        }
        return real(input, init);
      }) as typeof fetch;
    },
  });
}

/** `PREPARE` stands for getting the story ready, which a reload can cut off as well. */
const PREPARE = "prepare";

type Create<H extends CutOffHarness> = (resume: Resume) => Promise<H>;

async function start<H extends CutOffHarness>(
  create: Create<H>,
  storage: PodStorage,
  keys: KeyStore,
  day: number,
  wrap: Resume["wrap"] = (host) => host,
): Promise<H> {
  const harness = await create({ keys, storage, wrap });
  harness.day = day;
  return harness;
}

/** Do one step as the tour does it for a visitor, until the back offices are done as well. */
async function play(
  { table, clock }: CutOffOptions<CutOffHarness>,
  id: string,
  harness: CutOffHarness,
): Promise<void> {
  const step = table.steps[id];
  if (step !== undefined) harness.day = step.day;
  // Waiting for a back office that no longer runs is over as soon as nobody is working any more.
  const now = Date.now.bind(Date);
  let ahead = 0;
  let playing = harness.runner !== undefined && clock !== "real";
  const spy = playing ? vi.spyOn(Date, "now").mockImplementation(() => now() + ahead) : undefined;
  const hurry = (async () => {
    while (playing) {
      await new Promise((resolve) => setTimeout(resolve, 50));
      // A handler may have started during the pause. Drain it before advancing time.
      await harness.runner?.idle();
      ahead += 4_000;
    }
  })();
  try {
    await table.prepare(harness.world());
    if (step !== undefined) await playStep(table, id, harness.world());
  } finally {
    playing = false;
    await hurry;
    await harness.runner?.idle();
    spy?.mockRestore();
  }
}

/** A Turtle document as sorted statements, whatever its blank nodes are called. */
function statements(body: string, baseIRI: string): string {
  const quads = new Parser({ baseIRI, format: "text/turtle" }).parse(body) as Quad[];
  const about = new Map<string, Quad[]>();
  for (const quad of quads)
    about.set(quad.subject.value, [...(about.get(quad.subject.value) ?? []), quad]);
  const name = (term: Term, seen: readonly string[] = []): string => {
    if (term.termType !== "BlankNode") return term.id;
    if (seen.includes(term.value)) return "[again]";
    const inner = (about.get(term.value) ?? []).map(
      (quad) => `${quad.predicate.value} ${name(quad.object, [...seen, term.value])}`,
    );
    return `[${inner.sort().join("; ")}]`;
  };
  return quads
    .map((quad) => `${name(quad.subject)} ${quad.predicate.value} ${name(quad.object)}`)
    .sort()
    .join("\n");
}

/** The name a POST gives a resource is the server's choice: compare what it is called for. */
const RANDOM = /-[0-9a-f]{24}\b/g;
/** A signature is over text with blank node names of its own. */
const SIGNATURE = /("proofValue"[^"]*"|proofValue> "|proofValue ")z[1-9A-Za-z]+/g;
const DIGEST = /\b[0-9a-f]{64}\b/g;

/** An answer to a lender's questions, without the proofs: random each time, as its nonce is. */
function withoutProofs(body: string): string {
  if (!body.startsWith("{")) return body;
  const { nonce, statements: answers, ...rest } = JSON.parse(body) as Record<string, unknown>;
  if (nonce === undefined || !Array.isArray(answers)) return body;
  const asked = answers.map((each: { statement?: unknown }) => each.statement ?? each);
  return JSON.stringify({ ...rest, statements: asked });
}

/**
 * All that was ever written since the pods were made, as it stands now. A write is stored just before
 * it is logged, so one that the cut fell between is only found through `also`.
 */
async function stateOf(
  harness: CutOffHarness,
  storage: PodStorage,
  also: Iterable<string> = [],
): Promise<{ lines: string[]; written: ReadonlySet<string> }> {
  const written = new Set<string>(also);
  for (const entry of await storage.events())
    if (entry.source === "pod" && entry.method !== "GET" && entry.method !== "HEAD")
      if (entry.status >= 200 && entry.status < 300)
        written.add(`${entry.pod} ${entry.path.split("?")[0]}`);
  const lines: string[] = [];
  /** A digest differs as signatures do: compare what it is the digest of, if that is still there. */
  const digestOf = new Map<string, string>();
  for (const item of written) {
    const [pod, path] = item.split(" ") as [PodOwner, string];
    const url = harness.host.podUrl(pod, path);
    const response = await harness.host.fetchAs(pod)(url);
    if (response.status === 404) continue;
    const body = withoutProofs(await response.text());
    digestOf.set(createHash("sha256").update(body).digest("hex"), item);
    const type = response.headers.get("content-type") ?? "";
    const content = type.includes("turtle") ? statements(body, url) : body;
    lines.push(`${pod}${path} ${response.status}\n${content}`.replace(RANDOM, "-*"));
  }
  for (const key of ["subscriptions", "oneTimeGrants", "oneTimeBlocked"])
    for (const item of (await storage.getMeta<object[]>(key)) ?? []) {
      const { since: _, ...rest } = item as { since?: string };
      lines.push(`${key} ${JSON.stringify(rest)}`);
    }
  const compared = lines
    .map((line) =>
      line
        .replace(SIGNATURE, "$1*")
        .replace(DIGEST, (digest) => `digest of ${digestOf.get(digest) ?? "something else"}`),
    )
    .sort();
  return { lines: compared, written };
}

/** What differs, in words short enough to read. */
function difference(got: readonly string[], want: readonly string[]): string[] {
  const left = [...got];
  const missing = want.filter((line) => {
    const at = left.indexOf(line);
    if (at < 0) return true;
    left.splice(at, 1);
    return false;
  });
  const title = (line: string) => line.split("\n")[0] as string;
  const lines = (line: string | undefined) => line?.split("\n").slice(1) ?? [];
  return [
    ...missing.map((line) => {
      const other = left.find((candidate) => title(candidate) === title(line));
      if (other === undefined) return `missing: ${title(line)}`;
      const [had, has] = [lines(line), lines(other)];
      return [
        `different: ${title(line)}`,
        ...had.filter((each) => !has.includes(each)).map((each) => `  - ${each.slice(0, 300)}`),
        ...has.filter((each) => !had.includes(each)).map((each) => `  + ${each.slice(0, 300)}`),
      ].join("\n");
    }),
    ...left
      .filter((line) => !missing.some((other) => title(other) === title(line)))
      .map((line) => `extra: ${title(line)}`),
  ];
}

interface Played {
  readonly id: string;
  /** The day it was done on. */
  readonly day: number;
  readonly writes: readonly string[];
  /** The vaults before each of the writes. */
  readonly cutBefore: readonly Checkpoint[];
  /** The vaults after it. */
  readonly after: readonly string[];
  /** A completed step followed by a deliberate withdrawal and a fresh visitor approval. */
  readonly renewed?: readonly string[];
  /** Everything written until then. */
  readonly written: ReadonlySet<string>;
}

/**
 * For each step, the writes it was cut off before, as the method and path they are asked with
 * (`PUT alex/consents/h1-given`; `-*` stands for the random end of a posted name).
 */
type Cuts<T> = Readonly<Record<string, T>>;

export interface CutOffOptions<H extends CutOffHarness> {
  readonly table: DemoSteps;
  /** Keep real startup deadlines for steps that do not poll for a lost back office. */
  readonly clock?: "real" | "accelerated";
  readonly create: Create<H>;
  /** Cuts that once left a visitor stuck, or the story with something twice or missing. */
  readonly also?: Cuts<readonly string[]>;
  /** These interruptions end the permission. Only the visitor can renew it. */
  readonly renewal?: Cuts<{
    before: readonly string[];
    withdraw(world: World): Promise<unknown>;
  }>;
  /**
   * The few cuts that rightly leave more than an uninterrupted run: something meant to be used once
   * was used up with nothing to show for it, so it had to be asked for again. Names all that then
   * differs, and nothing else may.
   */
  readonly leaves?: Cuts<Cuts<readonly string[]>>;
}

/** The tests of one demo: see the head of this file. */
export function describeCutOff<H extends CutOffHarness>(options: CutOffOptions<H>): void {
  const { create, table } = options;
  const ids = [PREPARE, ...Object.keys(table.steps)];
  const all = process.env.CUT_OFF;
  const keys = memoryKeyStore();
  const played: Played[] = [];

  /** Cut step `id` off before write `n`, do it again on a new page, and say what is wrong. */
  async function cut(id: string, n: number): Promise<string[]> {
    const { after, cutBefore, day, renewed, writes, written } = played[ids.indexOf(id)] as Played;
    const storage = (cutBefore[n - 1] as Checkpoint).copy();
    const renew = options.renewal?.[id]?.before.includes(writes[n - 1] as string);
    if (renew) {
      // Probe catch-up separately. It must not repair the visitor's copy for the replay below.
      const guide = await start(create, storage.copy(), keys, day);
      try {
        await table.prepare(guide.world());
        await expect(playStep(table, id, guide.world(), "guide")).rejects.toThrow(
          "the visitor needs to approve another request",
        );
      } finally {
        guide.runner?.stop();
      }
    }
    const again = await start(create, storage, keys, day);
    try {
      await play(options, id, again);
      const [error] = again.errors ?? [];
      if (error !== undefined) return [`a back office failed: ${error}`];
      return difference(
        (await stateOf(again, storage, written)).lines,
        renew && renewed ? renewed : after,
      );
    } catch (error) {
      return [`doing it again failed: ${error}`];
    } finally {
      again.runner?.stop();
    }
  }

  describe(`${table.demo}: a step that a reload cuts off is finished when it is done again`, () => {
    beforeAll(async () => {
      const storage = new Checkpoint();
      let day = (Object.values(table.steps)[0] as { day: number }).day;
      for (const id of ids) {
        const writes = new Writes(storage);
        // Each step on a page of its own, as after the reload that follows it.
        const page = await start(create, storage, keys, day, writes.wrap);
        await play(options, id, page);
        page.runner?.stop();
        expect(page.errors ?? []).toEqual([]);
        const { lines: after, written } = await stateOf(page, storage);
        day = page.day;
        const result = { after, cutBefore: writes.vaults, day, id, writes: writes.asked, written };
        const renewal = options.renewal?.[id];
        if (!renewal) {
          played.push(result);
          continue;
        }
        // Compare every resource, including both receipts and the bank's new request.
        const copy = storage.copy();
        const reference = await start(create, copy, keys, day);
        try {
          await renewal.withdraw(reference.world());
          await play(options, id, reference);
          played.push({ ...result, renewed: (await stateOf(reference, copy, written)).lines });
        } finally {
          reference.runner?.stop();
        }
      }
    }, 180_000);

    test.each(ids)("%s", { timeout: 1_800_000 }, async (id) => {
      const { writes } = played[ids.indexOf(id)] as Played;
      const cuts = new Set<number>();
      if (all === "all" || all === id) for (let n = 1; n <= writes.length; n++) cuts.add(n);
      else if (all === undefined && writes.length > 1) {
        cuts.add(Math.ceil((writes.length + 1) / 2));
        cuts.add(writes.length);
        const leaves = Object.keys(options.leaves?.[id] ?? {});
        for (const write of [
          ...(options.also?.[id] ?? []),
          ...(options.renewal?.[id]?.before ?? []),
          ...leaves,
        ]) {
          expect(writes, `${id} no longer writes this`).toContain(write);
          for (const [at, each] of writes.entries()) if (each === write) cuts.add(at + 1);
        }
      }
      const failed: string[] = [];
      for (const n of [...cuts].sort((a, b) => a - b)) {
        const leaves = options.leaves?.[id]?.[writes[n - 1] as string] ?? [];
        const found = await cut(id, n);
        const titles = found.map((each) => each.split("\n")[0] as string);
        const wrong = [
          ...found.filter((_, at) => !leaves.includes(titles[at] as string)),
          ...leaves.filter((each) => !titles.includes(each)).map((each) => `not left: ${each}`),
        ];
        if (wrong.length > 0)
          failed.push(
            `cut off before write ${n} of ${writes.length}, ${writes[n - 1]}:\n${wrong.join("\n")}`,
          );
      }
      expect(failed.join("\n\n")).toBe("");
    });
  });
}

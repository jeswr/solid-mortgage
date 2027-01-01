// AUTHORED-BY Claude Opus 5.5
/**
 * Cairn's moving-house screens (flows.md section 2): Alex's one address record and its data
 * product description, changing it once, choosing who should know (the standing grants H1 to H6),
 * who has read it, withdrawing a grant, and the access log with totals counted from the log.
 */
import "./moving-house.css";
import type { AddressRecord, DataProduct } from "@mortgage/content/moving-house/address";
import {
  type AddressValue,
  DAY,
  NEW_ADDRESS,
  NEW_ADDRESS_AS_SAVED,
  OLD_ADDRESS,
  samePremises,
  streetLine,
} from "@mortgage/content/moving-house/facts";
import {
  ADDRESS_PATH,
  codeOf,
  HOLDER_GRANTS,
  HOLDERS,
  type Holder,
  PURPOSE_TEXT,
} from "@mortgage/content/moving-house/grants";
import {
  type ChangeReach,
  changeReach,
  type MovingHouseTotals,
  movingHouseTotals,
} from "@mortgage/content/moving-house/ledger";
import { MOVING_HOUSE_HOLDER, movingHouseLens } from "@mortgage/content/moving-house/mount";
import { twoLines } from "@mortgage/content/moving-house/org-file";
import { TOUR } from "@mortgage/content/moving-house/tour";
import { ORGS } from "@mortgage/content/orgs";
import { createDemoCalendar } from "@mortgage/demo-kit/calendar";
import type { LensEntry } from "@mortgage/demo-kit/contracts";
import {
  declinedCodes,
  onDeclineChange,
  rememberDeclined,
  takeBackDeclined,
} from "@mortgage/demo-kit/declined";
import { appUrl } from "@mortgage/demo-kit/urls";
import { defineJourneyLedger, type JourneyLedger } from "@mortgage/lens";
import { onEvent, onReset } from "@mortgage/pod-runtime";
import {
  type FormEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Link } from "wouter";
import { Screen } from "../../App.tsx";
import { Empty, Loading, OrgBadge, Problem } from "../../components/ui.tsx";
import { setWalletDay, usePodData, useWallet } from "../../runtime.tsx";
import { endOnDecision, useTourStep } from "../../tour-link.ts";

const journey = () => import("@mortgage/content/moving-house/journey");

const BACK = { href: "/moving", label: "Your address" };

function useAddress() {
  return usePodData(async (world) => (await journey()).openAddress(world));
}

/** A run of a wallet action with its outcome shown, never swallowed. */
function useRun() {
  const { run } = useWallet();
  const [state, setState] = useState<{ running: boolean; error?: unknown; done?: string }>({
    running: false,
  });
  const go = (label: string, action: Parameters<typeof run>[0], earliest: number = DAY.moved) => {
    setState({ running: true });
    run((world) => {
      // The guide normally advances the clock. A direct visit can still be on day one.
      if (world.day >= earliest) return action(world);
      setWalletDay(earliest, true);
      return action({ ...world, day: earliest });
    }).then(
      () => setState({ done: label, running: false }),
      (error: unknown) => setState({ error, running: false }),
    );
  };
  return { go, state };
}

function AddressLines({ address }: { address: AddressValue }) {
  return (
    <address className="mh-address">
      {streetLine(address)}
      <br />
      {address.locality}, {address.region} {address.postalCode}
    </address>
  );
}

/** The name on a button: the whole of it, so that no two read alike. */
const fullName = (holder: Holder) => (holder === "state" ? "the state" : ORGS[holder].organisation);

/** What Alex calls an organisation in a sentence. */
const nameOf = (holder: Holder) => (holder === "state" ? "the state" : ORGS[holder].short);

/** The organisations named in the address's data product description: who may read it now. */
function readersOf(product: DataProduct): string[] {
  const policies = [...product.policies];
  return HOLDERS.filter((holder) =>
    policies.some((policy) => policy.endsWith(`/policies/${codeOf(holder).toLowerCase()}`)),
  ).map(nameOf);
}

function RecordCard({ record, product }: { record: AddressRecord; product: DataProduct }) {
  const proved = [...record.derivedFrom].length > 0;
  const old = !samePremises(record.address, NEW_ADDRESS);
  const readers = readersOf(product);
  return (
    <section className="card" aria-labelledby="mh-record">
      <h2 id="mh-record">{old ? "On record: your old address" : "On record: your address"}</h2>
      <AddressLines address={record.address} />
      <dl className="fields">
        <div className="field">
          <dt>Kept by</dt>
          <dd>You. Only you can change it.</dd>
        </div>
        <div className="field">
          <dt>Who can read it</dt>
          <dd data-testid="mh-consumers">
            {readers.length === 0 ? "Only you" : sentence(readers.join(", "))}
          </dd>
        </div>
        <div className="field">
          <dt>Checked against</dt>
          <dd>{proved ? "Your deed recording receipt from closing" : "Nothing yet"}</dd>
        </div>
      </dl>
    </section>
  );
}

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Each organisation's own page for this record: what it has on file, before and now. */
const FILE_PAGES: Readonly<Record<Holder, string>> = {
  bank: "moving/address",
  county: "moving/treasurer",
  insurer: "moving/policies",
  payroll: "moving/address",
  servicer: "moving/address",
  state: "driver-services",
};

function FileLink({ holder }: { holder: Holder }) {
  return (
    <a className="mh-file" href={appUrl(holder, FILE_PAGES[holder])}>
      See {nameOf(holder)}'s record
    </a>
  );
}

const REACHED: Readonly<Record<ChangeReach, string>> = {
  read: "Updated",
  refused: "Refused",
  waiting: "Asking…",
};

/** After the correction: who has the address as it is now, from the vault's log. */
function Reach({
  entries,
  title,
  previous,
}: {
  entries: LensEntry[];
  title: string;
  previous?: AddressValue;
}) {
  const reach = changeReach(entries);
  const updated = HOLDERS.filter((holder) => reach[holder] === "read").length;
  return (
    <section className="card" aria-labelledby="mh-reach" aria-live="polite">
      <h2 id="mh-reach">
        {title}: {updated} updated
      </h2>
      <ul className="mh-reach">
        {HOLDERS.map((holder) => {
          const got = reach[holder];
          if (got === undefined) return null;
          return (
            <li key={holder} className={got} data-testid={`mh-reach-${holder}`}>
              <strong>{ORGS[holder].organisation}</strong>
              <span className="mh-state">{REACHED[got]}</span>
              {got === "refused" ? (
                <p className="small">
                  Your vault refused the read.{" "}
                  {previous ? (
                    <>
                      The previous address was <strong>{streetLine(previous)}</strong>.
                    </>
                  ) : (
                    "Any earlier copy may be out of date."
                  )}
                </p>
              ) : null}
              <FileLink holder={holder} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Step 1: "Your address". */
export function MovingHome() {
  const { data, error } = useAddress();
  return (
    <Screen title="Your address" page="Your address">
      {error !== undefined ? <Problem error={error} /> : null}
      {data === undefined && error === undefined ? <Loading what="your address" /> : null}
      {data !== undefined ? (
        <>
          {samePremises(data.record.address, NEW_ADDRESS) ? null : (
            <p className="mh-todo">
              <strong>You moved to {streetLine(NEW_ADDRESS)} yesterday.</strong> The state, the
              county, your bank, your insurer, payroll and your mortgage servicer all still have the
              old address.
            </p>
          )}
          <RecordCard record={data.record} product={data.product} />
          <Link href="/moving/address" className="button primary wide">
            {samePremises(data.record.address, NEW_ADDRESS) ? "Update address" : "Change address"}
          </Link>
        </>
      ) : null}
    </Screen>
  );
}

function Input({
  label,
  name,
  value,
  onChange,
  autoComplete,
  hint,
}: {
  label: string;
  name: keyof AddressValue;
  value: string;
  onChange: (name: keyof AddressValue, value: string) => void;
  autoComplete?: string;
  hint?: string;
}) {
  return (
    <label className={hint === undefined ? "mh-input" : "mh-input carried"}>
      <span>{label}</span>
      <input
        name={name}
        value={value}
        autoComplete={autoComplete}
        onChange={(event) => onChange(name, event.target.value)}
      />
      {hint === undefined ? null : <span className="mh-hint">{hint}</span>}
    </label>
  );
}

/** Steps 2 and 9: change the address once; later, correct the unit. */
export function MovingAddress() {
  const { data, error } = useAddress();
  const { go, state } = useRun();
  const [form, setForm] = useState<AddressValue>(NEW_ADDRESS_AS_SAVED);
  const [previous, setPrevious] = useState<AddressValue>();
  const set = (name: keyof AddressValue, value: string) =>
    setForm((previous) => {
      const next = { ...previous, [name]: value };
      if (name === "unit" && value.trim() === "") delete (next as { unit?: string }).unit;
      return next;
    });
  const current = data?.record.address;
  const moved = current !== undefined && samePremises(current, NEW_ADDRESS);
  const entries = useLog();
  // Alex notices the leftover unit a week later; the guided tour is still on the day of the move.
  const step = useTourStep();
  const unnoticed = step === "change";
  const correctable = moved && current?.unit !== undefined && !unnoticed;
  const correctOnMovingDay = data?.record.correctOnMovingDay && state.done !== "corrected";
  const corrected = moved && current?.unit === undefined && !correctOnMovingDay;
  // Both check the address on their first read, and each says so on its own page.
  const { readers } = movingHouseTotals(entries);
  const flagged = (readers.state ?? 0) > 0 && (readers.county ?? 0) > 0;
  const save = (event: FormEvent) => {
    event.preventDefault();
    go("saved", async (world) => (await journey()).saveNewAddress(world, form));
  };
  return (
    <Screen title="Change address" page="Change address" back={BACK}>
      {error !== undefined ? <Problem error={error} /> : null}
      {data === undefined && error === undefined ? <Loading what="your address" /> : null}
      {current !== undefined && !moved ? (
        <form className="card" onSubmit={save} aria-labelledby="mh-change">
          <h2 id="mh-change">New address</h2>
          <p className="muted small">Was: {twoLines(OLD_ADDRESS).join(", ")}</p>
          <div className="mh-form">
            <Input label="Number" name="number" value={form.number} onChange={set} />
            <Input
              label="Street"
              name="street"
              value={form.street}
              onChange={set}
              autoComplete="address-line1"
            />
            <Input
              label="Unit"
              name="unit"
              value={form.unit ?? ""}
              onChange={set}
              {...(form.unit === OLD_ADDRESS.unit
                ? { hint: "Filled in from your old address" }
                : {})}
            />
            <Input label="Town" name="locality" value={form.locality} onChange={set} />
            <Input label="State" name="region" value={form.region} onChange={set} />
            <Input
              label="ZIP"
              name="postalCode"
              value={form.postalCode}
              onChange={set}
              autoComplete="postal-code"
            />
          </div>
          <p className="small">
            Effective today. When you save, Cairn checks the street against the deed recording
            receipt in your vault.
          </p>
          <button
            type="submit"
            className="button primary wide"
            data-tour="wallet-mh-save-address"
            disabled={state.running}
          >
            {state.running ? "Saving…" : "Save address"}
          </button>
        </form>
      ) : null}
      {state.done === "saved" && !correctable && !corrected ? (
        <div className="notice success" role="status">
          <strong>Saved once, in your data vault</strong>
          <p>No organization has it yet. Next, you choose who should know.</p>
        </div>
      ) : null}
      {corrected ? <Reach entries={entries} title="Correction saved" previous={previous} /> : null}
      {correctOnMovingDay && step === "correction" ? (
        <div className="notice success" role="status">
          <strong>No correction needed</strong>
          <p>You saved {streetLine(NEW_ADDRESS)} without a unit on moving day.</p>
        </div>
      ) : null}
      {correctable ? (
        <section className="card" aria-labelledby="mh-correct">
          <h2 id="mh-correct">“{current?.unit}” should not be there</h2>
          <p>
            {flagged ? "The state and the county have both flagged it. " : null}
            {streetLine(NEW_ADDRESS)} is a house. The address you saved includes a unit number.
          </p>
          <p className="mh-swap">
            <s>{streetLine(current)}</s>
            <strong>{streetLine(NEW_ADDRESS)}</strong>
          </p>
          <button
            type="button"
            className="button primary wide"
            data-tour="wallet-mh-correct-unit"
            disabled={state.running}
            onClick={() => {
              setPrevious(current);
              go(
                "corrected",
                async (world) => (await journey()).correctUnit(world),
                DAY.correction,
              );
            }}
          >
            {state.running ? "Saving…" : "Save correction"}
          </button>
        </section>
      ) : null}
      {state.error !== undefined ? <Problem error={state.error} /> : null}
      {data !== undefined && moved ? (
        <RecordCard record={data.record} product={data.product} />
      ) : null}
    </Screen>
  );
}

interface GrantRow {
  holder: Holder;
  state: "active" | "expired" | "revoked" | "none";
}

async function loadGrants(world: Parameters<Parameters<typeof usePodData>[0]>[0]) {
  const { records } = await (await journey()).addressSharing(world);
  return HOLDERS.map<GrantRow>((holder) => {
    const record = records.find((r) => r.code === codeOf(holder));
    return { holder, state: record?.state ?? "none" };
  });
}

function HolderLine({ holder, children }: { holder: Holder; children?: ReactNode }) {
  const record = ORGS[holder];
  const { also, use } = HOLDER_GRANTS[codeOf(holder)];
  return (
    <div className="card-head">
      <OrgBadge slug={holder} />
      <div>
        <p>
          <strong>{record.organisation}</strong>
        </p>
        <p className="muted small">{use}</p>
        {also === undefined ? null : <p className="muted small">{also}</p>}
      </div>
      {children}
    </div>
  );
}

/** Step 3: who should know. */
export function MovingWho() {
  const grants = usePodData(loadGrants);
  const totals = movingHouseTotals(useLog());
  const { go, state } = useRun();
  const step = useTourStep();
  const resume = useRef<(() => Promise<void>) | undefined>(undefined);
  const declined = useSyncExternalStore(onDeclineChange, declinedCodes);
  const [choices, setChoices] = useState<Partial<Record<Holder, boolean>>>({});
  const pending = grants.data?.filter((row) => row.state !== "active") ?? [];
  const active = (grants.data?.length ?? 0) - pending.length;
  const readers = `${active} ${active === 1 ? "organization" : "organizations"}`;
  const chosen = ({ holder, state }: GrantRow) =>
    choices[holder] ?? (state === "none" && !declined.has(codeOf(holder)));
  const selected = pending.filter(chosen).map(({ holder }) => holder);
  const toggle = (holder: Holder, checked: boolean) => {
    // Rechecking a box just stages the change. Only approval can undo the previous refusal.
    if (!checked) rememberDeclined(codeOf(holder));
    setChoices((previous) => ({ ...previous, [holder]: checked }));
  };
  const decided = selected.length === 0 && pending.some((row) => row.state === "none");
  useEffect(() => {
    if (step !== "who" || !decided || state.running) return;
    resume.current = endOnDecision({
      title: active ? `Alex shared with ${readers}` : "Alex kept the address private",
      body: "The full example uses all six readers. You can still change your choices here.",
      links: [
        { href: appUrl("welcome"), label: "All demos" },
        { href: appUrl("welcome", "watch/moving-house"), label: "Watch the full move" },
      ],
    });
  }, [step, decided, state.running, active, readers]);
  return (
    <Screen title="Who should know" page="Who should know" back={BACK}>
      <p className="muted small mh-note">
        The agreed purpose is “{PURPOSE_TEXT}”. You decide who may read the address and can end
        access at any time. The vault cannot control how an organization uses a copy.
      </p>
      {grants.error !== undefined ? <Problem error={grants.error} /> : null}
      {grants.data === undefined && grants.error === undefined ? (
        <Loading what="who has access" />
      ) : null}
      {active > 0 ? (
        <div className="notice success" role="status">
          <strong>{readers} may read your address</strong>
          <p>
            “Has read it” means the vault logged a read. Open an organization’s page under Readers
            to see its record.
          </p>
        </div>
      ) : null}
      {grants.data !== undefined ? (
        <fieldset className="card mh-choose">
          <legend>Organizations</legend>
          {grants.data.map((row) => (
            <label key={row.holder} className="mh-choice">
              <input
                type="checkbox"
                checked={row.state === "active" || chosen(row)}
                disabled={row.state === "active" || state.running}
                onChange={(event) => toggle(row.holder, event.currentTarget.checked)}
              />
              <HolderLine holder={row.holder} />
              {row.state === "active" ? (
                <span className="mh-state">
                  {(totals.readers[row.holder] ?? 0) > 0 ? "Has read it" : "Can read it"}
                </span>
              ) : null}
            </label>
          ))}
          {pending.length === 0 ? null : selected.length === 0 ? (
            <p role="status">
              {active
                ? "No other organization will get access."
                : "Only you can read your address."}
            </p>
          ) : (
            <button
              type="button"
              className="button primary wide"
              data-tour="wallet-mh-approve"
              disabled={state.running}
              onClick={() =>
                go("approved", async (world) => {
                  await resume.current?.();
                  resume.current = undefined;
                  await (await import("./approve.ts")).approveAndSettle(world, selected);
                  takeBackDeclined(selected.map(codeOf));
                })
              }
            >
              {state.running ? "Approving…" : `Approve ${selected.length}`}
            </button>
          )}
        </fieldset>
      ) : null}
      {state.error !== undefined ? <Problem error={state.error} /> : null}
    </Screen>
  );
}

/** Every entry of the pods' request log, now and as it grows (a restart empties it). */
function useLog(): LensEntry[] {
  const [entries, setEntries] = useState<LensEntry[]>([]);
  useEffect(() => {
    let buffer: LensEntry[] = [];
    let timer: ReturnType<typeof setTimeout> | undefined;
    const flush = () => {
      clearTimeout(timer);
      timer = undefined;
      setEntries([...buffer]);
    };
    const stop = onEvent(
      (entry) => {
        buffer.push(entry);
        // A new address immediately invalidates all earlier reads, even in a busy log.
        if (
          entry.source === "pod" &&
          entry.pod === "alex" &&
          entry.kind === "write" &&
          entry.path === `/${ADDRESS_PATH}`
        )
          flush();
        else timer ??= setTimeout(flush, 50);
      },
      { replay: true },
    );
    const stopReset = onReset(() => {
      buffer = [];
      flush();
    });
    return () => {
      clearTimeout(timer);
      stop();
      stopReset();
    };
  }, []);
  return entries;
}

function Totals({ totals }: { totals: MovingHouseTotals }) {
  const items: [string, number, string][] = [
    ["records", totals.records, totals.records === 1 ? "address record" : "address records"],
    [
      "organisations",
      totals.organisations,
      totals.organisations === 1 ? "organization" : "organizations",
    ],
    ["reads", totals.reads, totals.reads === 1 ? "read of your address" : "reads of your address"],
    ["denied", totals.denied, totals.denied === 1 ? "refused read" : "refused reads"],
  ];
  return (
    <>
      <ul
        className="mh-totals"
        aria-label="Totals counted from the log"
        data-testid="moving-house-totals"
      >
        {items.map(([key, value, label]) => (
          <li key={key} data-metric={`moving-house.${key}`} data-value={value}>
            <strong>{value}</strong> {label}
          </li>
        ))}
      </ul>
      {totals.deedReads === 0 ? null : (
        <p className="muted small mh-note" data-testid="mh-all-reads">
          For this move, {totals.reads + totals.deedReads}{" "}
          {totals.reads + totals.deedReads === 1 ? "read" : "reads"} of your vault in all:{" "}
          {totals.reads} of your address, and {totals.deedReads} of your deed receipt.
        </p>
      )}
    </>
  );
}

/** Step 7: who has read the address. */
export function MovingReaders() {
  const totals = movingHouseTotals(useLog());
  const grants = usePodData(loadGrants);
  return (
    <Screen title="Who has read it" page="Who has read your address" back={BACK}>
      <p className="muted small mh-note">
        Counted from the log this demo keeps of every request to the vault. The vault checked your
        permission before each read.
      </p>
      <Totals totals={totals} />
      <ul className="mh-list">
        {HOLDERS.map((holder) => {
          const reads = totals.readers[holder] ?? 0;
          const state = grants.data?.find((row) => row.holder === holder)?.state;
          return (
            <li key={holder} className="card" data-testid={`mh-reader-${holder}`}>
              <HolderLine holder={holder}>
                <span className="mh-count">
                  {reads} {reads === 1 ? "read" : "reads"}
                </span>
              </HolderLine>
              {state === "revoked" ? <p className="small">You withdrew its access.</p> : null}
              {reads > 0 || state === "active" ? <FileLink holder={holder} /> : null}
            </li>
          );
        })}
      </ul>
    </Screen>
  );
}

/** Step 8: the standing grants, each one withdrawable. */
export function MovingSharing() {
  const grants = usePodData(loadGrants);
  const { go, state } = useRun();
  const shown = grants.data?.filter((row) => row.state !== "none") ?? [];
  // Six cards look alike and the bank's is not the first: the step that ends its access goes to it.
  const bank = useRef<HTMLLIElement>(null);
  const seekBank = useTourStep() === "revoke-bank" && shown.length > 0;
  useEffect(() => {
    if (seekBank) bank.current?.scrollIntoView({ block: "center" });
  }, [seekBank]);
  return (
    <Screen title="Who can read it" page="Who can read your address" back={BACK}>
      {grants.error !== undefined ? <Problem error={grants.error} /> : null}
      {grants.data === undefined && grants.error === undefined ? (
        <Loading what="who has access" />
      ) : null}
      {grants.data !== undefined && shown.length === 0 ? (
        <Empty>
          No organization can read your address yet.{" "}
          <Link href="/moving/who">Choose who should know</Link>
        </Empty>
      ) : null}
      <ul className="mh-list">
        {shown.map((row) => (
          <li
            key={row.holder}
            ref={row.holder === "bank" ? bank : undefined}
            className="card"
            data-testid={`mh-grant-${row.holder}`}
          >
            <HolderLine holder={row.holder} />
            {row.state === "active" ? (
              <p className="small">Can read your address, until you withdraw it.</p>
            ) : (
              <div className="notice mh-ended" role="status">
                <strong>Access withdrawn</strong>
                <p>
                  {ORGS[row.holder].organisation} can no longer read this address from your vault.
                  Any earlier copy stays on file.
                </p>
                <button
                  type="button"
                  className="button primary"
                  disabled={state.running}
                  onClick={() =>
                    go(row.holder, async (world) => {
                      await (await import("./approve.ts")).approveAndSettle(world, [row.holder]);
                      takeBackDeclined([codeOf(row.holder)]);
                    })
                  }
                >
                  Share again with {fullName(row.holder)}
                </button>
              </div>
            )}
            {row.state === "active" ? (
              <button
                type="button"
                className="button revoke"
                data-tour={row.holder === "bank" ? "wallet-mh-revoke-bank" : undefined}
                disabled={state.running}
                onClick={() =>
                  go(row.holder, async (world) => {
                    await (await journey()).withdrawAddressGrant(world, row.holder);
                    rememberDeclined(codeOf(row.holder));
                  })
                }
              >
                Withdraw {fullName(row.holder)}
              </button>
            ) : null}
          </li>
        ))}
      </ul>
      {state.error !== undefined ? <Problem error={state.error} /> : null}
    </Screen>
  );
}

/** Step 10: the access log, with totals counted from the same log. */
export function MovingLedger() {
  const entries = useLog();
  const totals = movingHouseTotals(entries);
  const mount = useRef<HTMLDivElement>(null);
  const ledger = useRef<JourneyLedger | null>(null);
  const pushed = useRef(0);
  useEffect(() => {
    defineJourneyLedger();
    const element = document.createElement("journey-ledger") as JourneyLedger;
    const calendar = createDemoCalendar();
    element.configure(
      {
        ...movingHouseLens(),
        app: "wallet",
        calendar: { dayOf: (d) => calendar.dayOf(d), label: (d) => calendar.label(d) },
        holder: MOVING_HOUSE_HOLDER,
        registry: ORGS,
      },
      {
        headingLevel: 2,
        steps: TOUR.map((step) => ({
          chapter: step.chapter,
          id: step.id,
          title: step.title,
          ...(step.clock ? { day: step.clock.day } : {}),
        })),
      },
    );
    mount.current?.append(element);
    ledger.current = element;
    pushed.current = 0;
    return () => {
      element.remove();
      ledger.current = null;
    };
  }, []);
  useEffect(() => {
    const element = ledger.current;
    if (element === null) return;
    for (const entry of entries.slice(pushed.current)) element.push(entry, { replayed: true });
    pushed.current = entries.length;
  }, [entries]);
  return (
    <Screen title="Access log" page="Access log" back={BACK}>
      <Totals totals={totals} />
      {Object.values(changeReach(entries)).includes("refused") ? (
        <Reach entries={entries} title="Your last change" />
      ) : null}
      <div ref={mount} className="mh-ledger" data-tour="mh-journey-ledger" />
    </Screen>
  );
}

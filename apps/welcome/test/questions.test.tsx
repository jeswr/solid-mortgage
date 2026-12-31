// AUTHORED-BY Claude Opus 5.6
import { TOUR as BUSINESS_KYB } from "@mortgage/content/business-kyb/tour";
import { MED_GRANTS } from "@mortgage/content/medication-handover/grants";
import { TOUR as MEDICATION } from "@mortgage/content/medication-handover/tour";
import { TOUR as MORTGAGE } from "@mortgage/content/mortgage/tour";
import { TOUR as MOTOR_CLAIM } from "@mortgage/content/motor-claim/tour";
import { TOUR as MOVING_HOUSE } from "@mortgage/content/moving-house/tour";
import { ORGS } from "@mortgage/content/orgs";
import { TOUR as REUSABLE_KYC } from "@mortgage/content/reusable-kyc/tour";
import { TOUR as SMALL_BUSINESS_LOAN } from "@mortgage/content/small-business-loan/tour";
import { LENDING_GRANTS } from "@mortgage/content/small-dollar-lending/grants";
import { TOUR as SMALL_DOLLAR } from "@mortgage/content/small-dollar-lending/tour";
import { appUrl } from "@mortgage/demo-kit/urls";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { memoryLocation } from "wouter/memory-location";
import { App } from "../src/App.tsx";
import { DEMOS, demoById, nextDemo } from "../src/demos.ts";
import { BOSS_QUESTIONS, JOB_QUESTIONS } from "../src/questions.ts";
import { ROLES } from "../src/roles.ts";

vi.mock("../src/guided-tour.ts", () => ({
  mountJourneyLedger: vi.fn(async () => () => undefined),
  readGrantsOnRecord: vi.fn(async () => []),
  startFresh: vi.fn(async () => undefined),
}));
Element.prototype.scrollIntoView ??= () => undefined;

const at = (path: string) => memoryLocation({ path }).hook;
const missing = async () => false;
const TOURS: Record<string, readonly { id: string; app: string; path: string }[]> = {
  "business-kyb": BUSINESS_KYB,
  "medication-handover": MEDICATION,
  mortgage: MORTGAGE,
  "motor-claim": MOTOR_CLAIM,
  "moving-house": MOVING_HOUSE,
  "reusable-kyc": REUSABLE_KYC,
  "small-business-loan": SMALL_BUSINESS_LOAN,
  "small-dollar-lending": SMALL_DOLLAR,
};
const ALL = [...BOSS_QUESTIONS, ...Object.values(JOB_QUESTIONS).flat()];

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

describe("the answers", () => {
  it("limits bank reliance to eligible institutions and explains the annual certification", () => {
    const liability = BOSS_QUESTIONS.find((item) => item.id === "liability")?.detail.join(" ");
    expect(liability).toMatch(/account.*formal.*relationship/i);
    expect(liability).toMatch(/anti-money laundering/i);
    expect(liability).toMatch(/federal functional regulator/i);
    expect(liability).toMatch(/contract.*certif.*(annually|each year).*checks/i);
    expect(liability).not.toMatch(/signature proves who/i);
  });

  it("distinguishes ending one permission from blocking every future read", () => {
    const control = BOSS_QUESTIONS.find((item) => item.id === "customer-control")?.answer;
    expect(control).toMatch(/another (permission|grant)/i);
    expect(control).not.toMatch(/next read is refused/i);
  });

  it("identifies voluntary sharing and the fictional lender's own credit policy", () => {
    const banking = BOSS_QUESTIONS.find((item) => item.id === "open-banking");
    expect(banking?.answer).toMatch(/voluntar|chooses to share/i);
    const score = JOB_QUESTIONS.mortgage?.find((item) => item.id === "borrower-score");
    expect(score?.answer).toMatch(/^Juniper/);
    expect(score?.answer).toMatch(/three-bureau report/);
  });

  it("avoids promising a permanent integration or a complete backup at every organization", () => {
    const explanation = BOSS_QUESTIONS.flatMap((question) => question.detail).join(" ");
    expect(explanation).not.toMatch(/one-time job|each organization in the demos keeps/i);
  });

  it("distinguishes ownership certification from quarterly loan conditions and overlapping access", () => {
    const loan = JOB_QUESTIONS["small-business-loan"];
    const ownership = loan?.find((item) => item.id === "ownership-certification");
    expect(ownership?.answer).toMatch(/first account.*certif/i);
    expect(ownership?.sources?.some(({ href }) => href.includes("fincen.gov"))).toBe(true);
    const early = loan?.find((item) => item.id === "ends-early");
    expect(early?.answer).toMatch(/loan agreement.*quarter/i);
    expect(early?.answer).toMatch(/30-day application/i);
    expect(early?.answer).not.toMatch(/next read is refused/i);
  });

  it("are one to three short sentences", () => {
    for (const { answer, id } of ALL) {
      expect(answer.split(/\s+/).length, id).toBeLessThanOrEqual(52);
      expect(answer.match(/[.?!](?=\s|$)/g)?.length, id).toBeLessThanOrEqual(3);
    }
  });

  it("link to the step they describe, where that demo's tour has it", () => {
    for (const { see, id } of ALL) {
      if (see === undefined) continue;
      const step = TOURS[see.demo]?.find((candidate) => candidate.id === see.step);
      expect(step, `${id}: ${see.demo} ${see.step}`).toBeDefined();
      expect([see.app, see.path], id).toEqual([step?.app, step?.path]);
    }
  });

  it("cover every demo with three or four questions, each about that demo", () => {
    expect(Object.keys(JOB_QUESTIONS).sort()).toEqual(DEMOS.map((demo) => demo.id).sort());
    for (const [demo, questions] of Object.entries(JOB_QUESTIONS)) {
      expect([3, 4], demo).toContain(questions.length);
      for (const { see } of questions) if (see !== undefined) expect(see.demo).toBe(demo);
    }
  });

  // The card said "for the life of the loan"; the demo shares the records for 30 days.
  it("state the terms the demos' own grants have", () => {
    const decision = LENDING_GRANTS.L1;
    expect(decision.days).toBe(30);
    expect(demoById("small-dollar-lending")?.here).toContain(`for ${decision.days} days`);
    expect(MED_GRANTS.M4.permissions.flatMap((permission) => permission.modes)).toEqual(["Read"]);
  });
});

describe("the questions page", () => {
  it("distinguishes a permitted credit check from a separate permission", () => {
    render(<App hook={at("/questions")} probe={missing} />);
    const rules = document.getElementById("rules")?.querySelector("details");
    expect(rules?.textContent).toContain("when a lender may obtain a credit report");
    expect(rules?.textContent).toContain("Fair Credit Reporting Act, section 604");
  });

  it("makes bank participation clear before expanding the legal background", () => {
    render(<App hook={at("/questions")} probe={missing} />);
    const section = document.getElementById("open-banking") as HTMLElement;
    expect(section.querySelector(".answer__short")?.textContent).toMatch(/participating bank/i);
    const detail = section.querySelector("details");
    expect(detail?.textContent).toMatch(/Section 1033.*court.*CFPB.*enforc/i);
    expect(detail?.textContent).toMatch(/reconsider/i);
    expect(detail?.querySelector('a[href*="consumerfinance.gov"]')).not.toBeNull();
    expect(screen.getByRole("main").textContent).not.toMatch(/\b20\d{2}\b/);
  });

  it("asks each question once, with its detail folded, and says it is not legal advice", () => {
    render(<App hook={at("/questions")} probe={missing} />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "Questions your boss will ask",
    );
    expect(screen.getByText(/not legal advice/)).toBeTruthy();
    for (const { id, question } of BOSS_QUESTIONS) {
      const section = document.getElementById(id) as HTMLElement;
      expect(within(section).getByRole("heading", { level: 2 }).textContent).toBe(question);
      expect(section.querySelector("details")?.open).toBe(false);
    }
  });

  it("is linked from every page's header and foot, each finder view, watch page and Real or simulated", () => {
    const inMain = (path: string, search = "") => {
      window.history.replaceState(null, "", `/${search}`);
      const { container, unmount } = render(<App hook={at(path)} probe={missing} />);
      expect(container.querySelector('.site-nav a[href="/questions"]')).not.toBeNull();
      expect(container.querySelector('.site-footer a[href="/questions"]')).not.toBeNull();
      const links = container.querySelectorAll('main a[href="/questions"]').length;
      unmount();
      return links;
    };
    for (const role of ROLES) expect(inMain("/", `?for=${role.id}`), role.id).toBe(1);
    for (const demo of DEMOS) expect(inMain(`/watch/${demo.id}`), demo.id).toBe(1);
    expect(inMain("/honesty")).toBe(1);
  });
});

describe("the end of a watch page", () => {
  it("suggests a demo about the same work, and never the loan straight after business KYB", () => {
    const next = Object.fromEntries(DEMOS.map((demo) => [demo.id, nextDemo(demo)?.id]));
    expect(next["motor-claim"]).toBe("moving-house");
    expect(next["medication-handover"]).toBeUndefined();
    expect(next["business-kyb"]).not.toBe("small-business-loan");
    for (const [id, suggested] of Object.entries(next)) {
      if (suggested === undefined) continue;
      expect(suggested).not.toBe(id);
      // Some kind of visitor has both in their list.
      const both = ROLES.some((role) => {
        const ids = role.demos.map(({ demo }) => demo);
        return ids.includes(id) && ids.includes(suggested);
      });
      expect(both, `${id} then ${suggested}`).toBe(true);
    }
  });

  it("offers the one healthcare demo's visitor a link to pass on, and Join in", async () => {
    const writeText = vi.fn(async (_text: string) => undefined);
    vi.stubGlobal(
      "navigator",
      Object.assign(Object.create(navigator), { clipboard: { writeText } }),
    );
    render(<App hook={at("/watch/medication-handover")} probe={missing} />);
    const end = within(screen.getByRole("region", { name: "Know someone who should see this?" }));
    expect(end.getByRole("link", { name: /^Join in/ }).getAttribute("href")).toMatch(/#join$/);
    fireEvent.click(end.getByRole("button", { name: "Copy the link for a colleague" }));
    expect(await end.findByText(/Link copied/)).toBeTruthy();
    expect(writeText.mock.calls[0]?.[0]).toMatch(/\/watch\/medication-handover$/);
  });

  it("shows the link when the browser will not copy it", async () => {
    vi.stubGlobal("navigator", Object.assign(Object.create(navigator), { clipboard: undefined }));
    render(<App hook={at("/watch/motor-claim")} probe={missing} />);
    fireEvent.click(screen.getByRole("button", { name: "Copy the link for a colleague" }));
    expect(await screen.findByText(/\/watch\/motor-claim$/)).toBeTruthy();
  });
});

describe("names", () => {
  it("spells EDMA out at its first use on each page", () => {
    for (const path of ["/", "/questions", "/watch/motor-claim"]) {
      const { container, unmount } = render(<App hook={at(path)} probe={missing} />);
      expect(container.querySelector(".site-header")?.textContent).toContain(
        "EDM Association (EDMA)",
      );
      unmount();
    }
  });

  it("gives the insurer and the county both of their jobs", () => {
    render(<App hook={at("/honesty")} probe={missing} />);
    expect(ORGS.insurer.role).toBe("Home and auto insurer");
    expect(ORGS.county.role).toMatch(/Recorder.*Treasurer/);
    expect(screen.getByRole("cell", { name: ORGS.insurer.role })).toBeTruthy();
    expect(screen.getByRole("cell", { name: ORGS.county.role })).toBeTruthy();
  });

  it("names the FHIR records the medication demo's list is made of", () => {
    expect(demoById("medication-handover")?.framing?.text).toMatch(
      /HL7 FHIR.*MedicationStatement, AllergyIntolerance and MedicationDispense/,
    );
  });
});

it("opens each answer's step inside the guided tour", () => {
  render(<App hook={at("/questions")} probe={missing} />);
  for (const { see } of BOSS_QUESTIONS) {
    if (see === undefined) continue;
    const link = screen.getByRole("link", { name: `See it in the demo: ${see.label}` });
    expect(link.getAttribute("href")).toBe(
      appUrl(see.app, see.path, { tour: see.demo, step: see.step }),
    );
  }
});

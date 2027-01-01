// AUTHORED-BY Codex GPT-6
import {
  DAY,
  HOLD_INSTRUCTION,
  PRACTICE_CHANGE,
} from "@mortgage/content/medication-handover/facts";
import type { QueueLine } from "@mortgage/content/medication-handover/journey";
import { createDemoCalendar } from "@mortgage/demo-kit/calendar";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { memoryLocation } from "wouter/memory-location";
import { App } from "../src/App.tsx";

// jsdom has no layout.
HTMLElement.prototype.scrollIntoView = vi.fn();

const calendar = createDemoCalendar("2026-01-05");
const heldOn = calendar.clock(DAY.discharge);
const { medicine } = PRACTICE_CHANGE;
const line: QueueLine = {
  key: medicine.key,
  now: medicine,
  dosage: medicine.dosage,
  status: "stopped",
  heldOn,
};
const reason = {
  author: "Dr Lena Marsh",
  organisation: "Practice",
  text: PRACTICE_CHANGE.why,
  recorded: calendar.clock(DAY.consultation),
};
const refreshQueue = vi.fn<() => Promise<QueueLine[]>>();
vi.mock("../src/runtime.ts", async (original) => ({
  ...(await original<typeof import("../src/runtime.ts")>()),
  appWorld: async () => ({}),
  useDateOf: () => (day: number) => calendar.clock(day),
  journey: async () => ({
    pharmacyRecordUrl: () => "supply",
    readPharmacyRecords: async () => [
      {
        value: "supply",
        whenHandedOver: heldOn,
        medicine: { product: "Atorvastatin" },
        quantity: 30,
      },
      { value: "hold", whenHandedOver: heldOn, medicine, isHeld: true, dosage: HOLD_INSTRUCTION },
    ],
    refreshQueue,
  }),
}));

afterEach(() => {
  cleanup();
  refreshQueue.mockReset();
});

test.each([
  { label: "missing", partial: line },
  { label: "from the hold", partial: { ...line, why: { ...reason, recorded: heldOn } } },
])("a stop with details $label stays distinct from an undecided hold", async ({ partial }) => {
  refreshQueue
    .mockResolvedValueOnce([{ ...line, status: "unchanged" }])
    .mockResolvedValueOnce([partial])
    .mockResolvedValueOnce([{ ...line, why: reason }]);
  render(<App hook={memoryLocation({ path: "/queue" }).hook} />);
  fireEvent.click(await screen.findByRole("button", { name: "Refresh" }));
  await screen.findByText(/still awaiting a decision/);

  fireEvent.click(screen.getByRole("button", { name: "Refresh again" }));
  const row = await screen.findByTestId("line-simvastatin");
  expect(row.textContent).toContain("Stopped");
  expect(row.textContent).toContain("Details pending");
  expect(row.textContent).not.toContain("No change recorded");
  expect(screen.queryByText(/still awaiting a decision|her doctor has since stopped/)).toBeNull();
  expect(screen.queryByText(/Dr Lena Marsh|can be closed/)).toBeNull();
  expect(screen.getByTestId("pharmacy-supplied").textContent).toContain("marked as stopped");
  expect(screen.getByText(/Refresh again for the details/).getAttribute("role")).toBe("status");

  fireEvent.click(screen.getByRole("button", { name: "Refresh again" }));
  const decision = await screen.findByTestId("pharmacy-decided");
  expect(decision.textContent).toContain("stopped by Dr Lena Marsh");
  expect(decision.textContent).toContain("can be closed");
  expect(screen.queryByText(/Details pending|Refresh again for the details/)).toBeNull();
  expect(screen.getByTestId("pharmacy-supplied").textContent).toContain(
    "her doctor has since stopped",
  );
});

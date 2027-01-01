// AUTHORED-BY Codex GPT-6
import { CAR, INCIDENT } from "@mortgage/content/motor-claim/facts";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { MotorClaimFile } from "../src/sections/motor-claim/MotorClaim.tsx";

let description: string | undefined;
let assessed = false;
const write = vi.fn();
vi.mock("@mortgage/content/motor-claim/journey", () => ({
  changeReport: async (_world: unknown, text: string) => write(text),
}));
vi.mock("../src/runtime.tsx", async (original) => ({
  ...(await original<typeof import("../src/runtime.tsx")>()),
  usePodData: () => ({
    data: {
      draft: [],
      file: {
        damageReport: assessed ? { damage: ["Broken left tail light"] } : undefined,
        incident:
          description === undefined
            ? undefined
            : { ...INCIDENT, description, occurredAt: new Date("2026-10-01T08:40Z"), vehicle: CAR },
      },
      photos: [],
    },
  }),
  useWallet: () => ({
    runApart: async (action: (world: object) => Promise<unknown>) => action({}),
  }),
}));

afterEach(() => {
  cleanup();
  description = undefined;
  assessed = false;
  write.mockReset();
});

const button = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name });
const report = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: "What happened" });
const change = (value: string) => fireEvent.change(report(), { target: { value } });

test("clearing a ready draft cannot silently save the sample report", () => {
  render(<MotorClaimFile />);
  expect(button("Start claim").disabled).toBe(false);
  change("  \n ");
  expect(button("Start claim").disabled).toBe(true);
  expect(report().getAttribute("aria-invalid")).toBe("true");
  change("It was raining.");
  expect(button("Start claim").disabled).toBe(false);
});

test("a missing damage report does not mean the claim is still private", () => {
  description = INCIDENT.description;
  render(<MotorClaimFile />);
  const saved = screen.getByTestId("mc-saved").textContent;
  expect(saved).not.toContain("Only you");
  expect(saved).toContain("Access");
});

test("a filed damage report does not imply Wrenfield still has access to edits", async () => {
  description = INCIDENT.description;
  assessed = true;
  const page = render(<MotorClaimFile />);
  fireEvent.click(button("Change your report"));
  change("I was in the car.");
  fireEvent.click(button("Save change"));
  description = "I was in the car.";
  page.rerender(<MotorClaimFile />);
  const receipt = await screen.findByTestId("mc-report-changed");
  expect(receipt.textContent).toContain("while it has access");
});

test("a failed report change stays editable and can be retried without retyping", async () => {
  description = INCIDENT.description;
  write.mockRejectedValueOnce(new Error("Write failed")).mockResolvedValueOnce("saved");
  const page = render(<MotorClaimFile />);
  fireEvent.click(button("Change your report"));
  expect(button("Save change").disabled).toBe(true);
  change("I was in the car.");
  fireEvent.click(button("Save change"));
  expect(report().disabled).toBe(true);
  expect(button("Cancel").disabled).toBe(true);
  await screen.findByRole("alert");
  expect(report().value).toBe("I was in the car.");
  expect(report().disabled).toBe(false);
  expect(screen.queryByTestId("mc-report-changed")).toBeNull();
  fireEvent.click(button("Save change"));
  await screen.findByRole("button", { name: "Change your report" });
  expect(write.mock.calls).toEqual([["I was in the car."], ["I was in the car."]]);
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.queryByTestId("mc-report-changed")).toBeNull();
  description = "I was in the car.";
  page.rerender(<MotorClaimFile />);
  expect(screen.getByTestId("mc-report-changed").textContent).toContain("Your change is saved");
});

test("cancelling a failed change discards its text and the old error", async () => {
  description = INCIDENT.description;
  write.mockRejectedValueOnce(new Error("Write failed"));
  render(<MotorClaimFile />);
  fireEvent.click(button("Change your report"));
  change("It was raining.");
  fireEvent.click(button("Save change"));
  await screen.findByRole("alert");
  fireEvent.click(button("Cancel"));
  expect(screen.queryByRole("alert")).toBeNull();
  fireEvent.click(button("Change your report"));
  expect(report().value).toBe(INCIDENT.description);
  expect(screen.queryByRole("alert")).toBeNull();
  expect(write).toHaveBeenCalledTimes(1);
});

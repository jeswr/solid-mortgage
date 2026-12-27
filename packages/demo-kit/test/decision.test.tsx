// @vitest-environment jsdom
// AUTHORED-BY GPT-6.3 Astra
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { checkDecision, declineSharing } from "../src/decision.js";
import { forgetDeclined, takeBackDeclined, wasDeclined } from "../src/declined.js";
import { SharingAction } from "../src/react.js";

afterEach(() => {
  cleanup();
  forgetDeclined();
});

test("an old yes cannot clear another refusal, even after a fresh approval", () => {
  const oldYes = checkDecision(["G4"]);
  declineSharing(["G4"]);
  const reconsider = checkDecision(["G4"], true);
  reconsider();
  declineSharing(["G4"]);
  takeBackDeclined(["G4"]);
  expect(oldYes).toThrow(/declined/);
  expect(reconsider).toThrow(/declined/);
  checkDecision(["G4"])();
});

test("an interrupted order promises both permissions are off only after withdrawal succeeds", async () => {
  let fail!: (error: Error) => void;
  const pending = new Promise<void>((_, reject) => {
    fail = reject;
  });
  let attempt = 0;
  render(
    <SharingAction
      codes={["G5", "G6"]}
      yes="Share again"
      onDecline={async () => {
        if (!attempt++) return pending;
      }}
    >
      Order
    </SharingAction>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Decline" }));
  expect(["G5", "G6"].every(wasDeclined)).toBe(true);
  expect(screen.queryByText(/sharing stays off/i)).toBeNull();
  fail(new Error("busy"));
  await screen.findByRole("alert");
  expect(screen.queryByText(/sharing stays off/i)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Decline" }));
  await screen.findByText(/sharing stays off/i);
});

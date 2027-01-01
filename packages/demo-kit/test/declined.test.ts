// AUTHORED-BY GPT-6.3 Astra
// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import {
  forgetDeclined,
  rememberDeclined,
  takeBackDeclined,
  wasDeclined,
} from "../src/declined.js";

afterEach(forgetDeclined);

it("keeps answers with the shared demo across tabs until approval or restart", () => {
  const codes = ["M2", "M3", "M4", "C2", "K1", "K2", "S2", "S3", "L1", "H1", "one-time-identity"];
  for (const code of codes) rememberDeclined(code);
  rememberDeclined("mortgage", "shared");
  // A new tab sees the same vaults and local storage, with no session storage from the first.
  sessionStorage.clear();
  expect(codes.filter(wasDeclined)).toEqual(codes);
  takeBackDeclined(["M3", "C2"]);
  expect(codes.filter(wasDeclined)).toEqual(codes.filter((code) => code !== "M3" && code !== "C2"));
  expect(wasDeclined("mortgage")).toBe(true);
  forgetDeclined();
  expect([...codes, "mortgage"].some(wasDeclined)).toBe(false);
});

it("a fresh demo also discards a one-read answer still queued behind the writer", () => {
  const queue = "wallet:queued:one-time-identity";
  localStorage.setItem(queue, "old question");
  forgetDeclined();
  expect(localStorage.getItem(queue)).toBeNull();
});

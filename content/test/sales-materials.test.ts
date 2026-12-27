// AUTHORED-BY GPT-6.3 Astra
import { readFileSync } from "node:fs";
import { ORG_SLUGS } from "@mortgage/demo-kit/registry";
import { expect, test } from "vitest";
import { stepsBefore } from "../mortgage/catch-up.js";
import { MORTGAGE_LABELS } from "../mortgage/labels.js";
import { STEPS } from "../mortgage/steps.js";
import { podUrl, statusOf } from "../mortgage/world.js";
import { playStep } from "../steps.js";
import { createHarness } from "./mortgage/harness.js";

const read = (file: string) => readFileSync(new URL(`../../${file}`, import.meta.url), "utf8");

test("the FAQ distinguishes the whole site and the mortgage demo, and counts only targeted shapes", () => {
  const faq = read("docs/sales/technical-faq.md");
  const records: Record<string, { target?: string }> = JSON.parse(
    read("packages/data-model/shapes/records.json"),
  );
  const targets = Object.values(records).filter(({ target }) => target).length;
  expect.soft(faq).toContain(`${ORG_SLUGS.length} organization apps`);
  expect.soft(faq).toMatch(/mortgage (demo|journey).*13 apps/i);
  expect.soft(faq).toContain(`${targets} targeted`);
  expect.soft(faq).not.toMatch(/nine closed SHACL shapes/i);
  expect
    .soft(faq)
    .not.toMatch(/real authenticated presentation happens|no simulated bypass in any mode/);
});

test("the binding examples describe the records at the listed paths", () => {
  const table = read("docs/sales/fibo-mismo-binding.md");
  expect.soft(table).toMatch(/Contact details.*profile\/contact/i);
  expect.soft(table).toMatch(/Title commitment.*title-commitment/i);
  expect.soft(table).toContain("mort:titleRequirement");
  expect.soft(table).toContain("mort:titleException");
  expect.soft(table).toContain("dcterms:created");
  expect.soft(table).not.toContain("isGeneratedBy` (AUS)");
});

test("the nine binding examples lead to the named owner's records after the loan sale", async () => {
  const table = read("docs/sales/fibo-mismo-binding.md");
  const entries = [...table.matchAll(/^### (\d+)\. (.+?) [—-] `(\/[^\x60]+)`/gm)];
  expect(entries).toHaveLength(9);
  const h = await createHarness();
  try {
    for (const id of stepsBefore("servicer-connect")) {
      h.day = STEPS.steps[id]?.day ?? h.day;
      await playStep(STEPS, id, h.world());
      await h.runner.idle();
    }
    expect(h.errors).toEqual([]);
    const world = h.world();
    const locations = new Set<string>();
    for (const [, index, name, path] of entries) {
      if (!path || !name) throw new Error("Missing example");
      const owner = name.includes("Juniper") ? "lender" : "alex";
      const key = owner === "alex" ? path : `lender:${path}`;
      locations.add(key);
      expect.soft(MORTGAGE_LABELS[key], key).toBeDefined();
      const url = podUrl(world, owner, path.slice(1));
      expect
        .soft(await statusOf(world.fetchAs(owner), url), `${index}. ${owner} ${path}`)
        .toBe(200);
      if (owner === "lender")
        expect.soft(await statusOf(world.fetchAs("alex"), url), key).toBe(403);
    }
    expect(locations.size).toBe(9);
    expect([...locations].filter((key) => key.startsWith("lender:"))).toHaveLength(2);
  } finally {
    h.runner.stop();
  }
}, 180_000);

test("the servicer handout separates sharing and notice delivery from optional autopay", () => {
  const page = read("docs/sales/one-pagers/truist.md").replace(/\s+/g, " ");
  expect.soft(page).toMatch(/contact details and (proof|evidence) of insurance/i);
  expect.soft(page).toMatch(/transfer notice and (an? |the )?escrow statement/i);
  expect.soft(page).toMatch(/autopay.*(separate|off)/i);
  expect.soft(page).not.toMatch(/asks for three|three things|the payment mandate and/i);
  expect.soft(page).toContain("section-1024.33");
});

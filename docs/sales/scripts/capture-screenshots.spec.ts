// AUTHORED-BY Claude Opus 5.5
/**
 * Capture the one-pager screenshots (sm-hle). Each test walks one demo's guided path with
 * "Do it for me" (the acceptance suite's walker, e2e/support/walk.ts) from fresh demo data and
 * screenshots the page when a listed step is done, Lens included. Nothing is staged: every
 * screen shows what the pods hold at that point of the journey.
 *
 * Run pnpm run build, then pnpm exec playwright test -c docs/sales/scripts/playwright.config.ts --trace off
 * Add --update-snapshots=none to compare with the checked-in images without replacing them.
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { crc32, deflateSync } from "node:zlib";
import { expect, type Page, test } from "@playwright/test";
import { TOUR as KYB_TOUR } from "../../../content/business-kyb/tour.ts";
import { AUTOPAY } from "../../../content/mortgage/facts.ts";
import { isOk, isPodEntry, podLogSoon, podRelative } from "../../../e2e/support/pod.ts";
import type { TourStep } from "../../../e2e/support/tour-content.ts";
import { loadMortgageTour } from "../../../e2e/support/tour-content.ts";
import { walkTour } from "../../../e2e/support/walk.ts";

const IMG = resolve(import.meta.dirname, "..", "one-pagers", "img");
/** PNG budget per image (the one-pagers are read as Markdown and exported to PDF). */
const MAX_BYTES = 400 * 1024;

/** Step id → image file names (one step can serve two pagers). */
const MORTGAGE_SHOTS: Readonly<Record<string, readonly string[]>> = {
  welcome: ["verizon-vault-home.png"],
  "bank-share": ["mastercard-bank-share.png"],
  "bureau-share": ["equifax-bureau-share.png"],
  "lender-b-received": ["fifth-third-received.png"],
  "apply-submit": ["bank-of-america-application.png"],
  "aus-source-checks": ["freddie-mac-source-checks.png"],
  "intent-to-proceed": ["bank-of-america-loan-estimate.png"],
  "appraisal-report": ["cotality-appraisal.png"],
  "title-commitment": ["first-american-commitment.png"],
  "insurance-bind": ["usaa-insurance-bind.png"],
  "refresh-clear": ["equifax-reissue.png"],
  "closing-sign": ["wolters-kluwer-closing.png"],
  "servicer-connect": ["truist-servicer-connect.png"],
  "revoke-juniper": ["verizon-sharing.png"],
  ledger: ["truist-ledger.png"],
};

const KYB_SHOTS: Readonly<Record<string, readonly string[]>> = {
  "org-identity": ["gleif-registry-identity.png"],
};

/** The RGBA pixels of a PNG, decoded by the browser in a blank page (no image library needed). */
async function pixels(
  page: Page,
  png: Buffer,
): Promise<{ width: number; height: number; rgba: Buffer }> {
  const scratch = await page.context().newPage();
  try {
    const out = await scratch.evaluate(async (data) => {
      const blob = await (await fetch(`data:image/png;base64,${data}`)).blob();
      const bitmap = await createImageBitmap(blob);
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("no 2d context");
      ctx.drawImage(bitmap, 0, 0);
      const bytes = new Uint8Array(ctx.getImageData(0, 0, bitmap.width, bitmap.height).data.buffer);
      let binary = "";
      for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      }
      return { width: bitmap.width, height: bitmap.height, data: btoa(binary) };
    }, png.toString("base64"));
    return { width: out.width, height: out.height, rgba: Buffer.from(out.data, "base64") };
  } finally {
    await scratch.close();
  }
}

function chunk(type: string, data: Buffer): Buffer {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, crc]);
}

/**
 * Encode RGB pixels as a PNG with each channel rounded to multiples of `step` (1 keeps them
 * exact), a per-row filter chosen by the minimum-sum heuristic and maximum deflate. Rounding
 * the anti-aliased edges is not visible at the size the one-pagers show the image.
 */
function encodePng(width: number, height: number, rgba: Buffer, step: number): Buffer {
  const stride = width * 3;
  const rgb = Buffer.alloc(stride * height);
  for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
    for (let c = 0; c < 3; c++) {
      rgb[j + c] = Math.min(255, Math.round((rgba[i + c] as number) / step) * step);
    }
  }
  const raw = Buffer.alloc((stride + 1) * height);
  const candidate = Buffer.alloc(stride);
  for (let y = 0; y < height; y++) {
    const row = rgb.subarray(y * stride, (y + 1) * stride);
    const prev = y > 0 ? rgb.subarray((y - 1) * stride, y * stride) : Buffer.alloc(stride);
    let best = -1;
    let bestSum = Number.POSITIVE_INFINITY;
    let bestRow = Buffer.alloc(0);
    for (let filter = 0; filter < 5; filter++) {
      let sum = 0;
      for (let x = 0; x < stride; x++) {
        const a = x >= 3 ? (row[x - 3] as number) : 0;
        const b = prev[x] as number;
        const c = x >= 3 ? (prev[x - 3] as number) : 0;
        let predictor = 0;
        if (filter === 1) predictor = a;
        else if (filter === 2) predictor = b;
        else if (filter === 3) predictor = (a + b) >> 1;
        else if (filter === 4) {
          const p = a + b - c;
          const pa = Math.abs(p - a);
          const pb = Math.abs(p - b);
          const pc = Math.abs(p - c);
          predictor = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
        }
        const value = ((row[x] as number) - predictor) & 0xff;
        candidate[x] = value;
        sum += value < 128 ? value : 256 - value;
      }
      if (sum < bestSum) {
        bestSum = sum;
        best = filter;
        bestRow = Buffer.from(candidate);
      }
    }
    raw[y * (stride + 1)] = best;
    bestRow.copy(raw, y * (stride + 1) + 1);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bit depth
  header[9] = 2; // truecolour
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

async function shoot(page: Page, files: readonly string[]): Promise<void> {
  // Let entry animations and late renders finish; the screenshot itself freezes the rest.
  await page.waitForLoadState("networkidle").catch(() => undefined);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1_500);
  const shot = await page.screenshot({ animations: "disabled" });
  const { width, height, rgba } = await pixels(page, shot);
  let png = shot;
  for (const step of [1, 4, 8, 16]) {
    if (png.length <= MAX_BYTES) break;
    png = encodePng(width, height, rgba, step);
  }
  for (const file of files) {
    if (test.info().config.updateSnapshots === "none") {
      // Allow minor rendering differences (for example, the dates in the demo calendar).
      expect.soft(png).toMatchSnapshot(file, { maxDiffPixelRatio: 0.001 });
    } else {
      writeFileSync(resolve(IMG, file), png);
      console.log(`captured ${file} (${Math.round(png.length / 1024)} KB) from ${page.url()}`);
    }
    expect
      .soft(png.length, `${file} is over the ${MAX_BYTES / 1024} KB budget`)
      .toBeLessThanOrEqual(MAX_BYTES);
  }
}

async function walkAndShoot(
  page: Page,
  tour: { demo: string; steps: TourStep[] },
  shots: Readonly<Record<string, readonly string[]>>,
): Promise<void> {
  const indices = Object.keys(shots).map((id) => tour.steps.findIndex((s) => s.id === id));
  expect(indices, "every shot names a step of the tour").not.toContain(-1);
  const last = Math.max(...indices);
  const result = await walkTour(page, tour, {
    to: last + 1,
    onDone: async (step) => {
      const files = shots[step.id];
      if (step.id === "aus-source-checks") {
        const rows = page.locator('[data-tour="aus-source-checks"] tbody tr');
        await expect(rows).toHaveCount(2);
        for (const path of ["/credentials/employment-income", "/credentials/assets"])
          await expect(rows.filter({ hasText: path })).toHaveCount(1);
      }
      if (step.id === "servicer-connect") {
        // Connect lists what Marigold may read. Only the account page says "Autopay is
        // off". Check the actual writes here without adding reads to the final ledger.
        const written = (await podLogSoon(page))
          .filter(isPodEntry)
          .filter((entry) => entry.pod === "alex" && entry.kind === "write" && isOk(entry.status))
          .map((entry) => podRelative(entry.path, entry.pod));
        expect(written).toContain("/mortgage/servicing/transfer-notice");
        expect(written).toContain("/mortgage/servicing/escrow-statement");
        expect(written).not.toContain(`/${AUTOPAY.path}`);
        await expect(page.getByRole("main")).toContainText("It does not turn on autopay.");
        await expect(page.getByRole("status").filter({ hasText: "Connected." })).toContainText(
          "Autopay is optional.",
        );
      }
      if (files) await shoot(page, files);
    },
  });
  expect(result.error, result.error).toBeUndefined();
}

test("mortgage guided path", async ({ page }) => {
  await walkAndShoot(page, await loadMortgageTour(), MORTGAGE_SHOTS);
});

test("business onboarding (KYB) guided path", async ({ page }) => {
  await walkAndShoot(page, { demo: "business-kyb", steps: [...KYB_TOUR] }, KYB_SHOTS);
});

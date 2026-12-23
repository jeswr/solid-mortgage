/**
 * Boots the built app with `next start` on a free port and asserts the /mort
 * and /shapes namespace documents are served with correct content negotiation. Requires the
 * production build to exist (turbo orders test after build via typecheck).
 */
import { type ChildProcess, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import net from "node:net";
import path from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";

const APP_ROOT = path.resolve(import.meta.dirname, "..");
const VOCAB_TTL = path.resolve(APP_ROOT, "..", "..", "vocab", "mort.ttl");
const require = createRequire(import.meta.url);

function freePort(): Promise<number> {
  return new Promise((resolvePort, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (address === null || typeof address === "string") {
        reject(new Error("could not allocate a port"));
        return;
      }
      server.close(() => resolvePort(address.port));
    });
  });
}

let child: ChildProcess | undefined;
let baseUrl = "";

beforeAll(async () => {
  if (!existsSync(path.join(APP_ROOT, ".next"))) {
    throw new Error("production build missing - run `pnpm run build` for @mortgage/vocab first");
  }
  const port = await freePort();
  baseUrl = `http://127.0.0.1:${port}`;
  const nextBin = path.join(path.dirname(require.resolve("next/package.json")), "dist/bin/next");
  child = spawn(process.execPath, [nextBin, "start", "--port", String(port)], {
    cwd: APP_ROOT,
    stdio: "ignore",
  });
  const deadline = Date.now() + 60_000;
  for (;;) {
    try {
      const response = await fetch(`${baseUrl}/mort`, { headers: { accept: "text/turtle" } });
      if (response.ok) return;
    } catch {
      // server not up yet
    }
    if (Date.now() > deadline) throw new Error("next start did not become ready within 60s");
    await new Promise((resolveDelay) => setTimeout(resolveDelay, 250));
  }
}, 90_000);

afterAll(() => {
  child?.kill("SIGTERM");
});

test("serves the source Turtle verbatim for Accept: text/turtle", async () => {
  const response = await fetch(`${baseUrl}/mort`, { headers: { accept: "text/turtle" } });
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("text/turtle; charset=utf-8");
  expect(response.headers.get("vary")?.toLowerCase()).toContain("accept");
  expect(await response.text()).toBe(await readFile(VOCAB_TTL, "utf8"));
});

test("serves compacted JSON-LD for Accept: application/ld+json", async () => {
  const response = await fetch(`${baseUrl}/mort`, {
    headers: { accept: "application/ld+json" },
  });
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("application/ld+json");
  const document = JSON.parse(await response.text());
  expect(document["@context"].mort).toBe("https://solid-mortgage-vocab.vercel.app/mort#");
  expect(JSON.stringify(document)).toContain("mort:ZkOperandAnchor");
});

test("serves the documentation table for a browser Accept header", async () => {
  const response = await fetch(`${baseUrl}/mort`, {
    headers: { accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8" },
  });
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
  expect(response.headers.get("x-robots-tag")).toBe("noindex");
  const html = await response.text();
  expect(html).toContain('id="ZkOperandAnchor"');
  expect(html).toContain("mort:monthlyGrossIncomeUsd");
});

test("returns 406 for unsupportable Accept headers", async () => {
  const response = await fetch(`${baseUrl}/mort`, { headers: { accept: "image/png" } });
  expect(response.status).toBe(406);
  expect(await response.text()).toContain("text/turtle");
});

test("serves the bundled shapes document at /shapes (sm-cni)", async () => {
  const turtle = await fetch(`${baseUrl}/shapes`, { headers: { accept: "text/turtle" } });
  expect(turtle.status).toBe(200);
  expect(turtle.headers.get("content-type")).toBe("text/turtle; charset=utf-8");
  expect(turtle.headers.get("vary")?.toLowerCase()).toContain("accept");
  const body = await turtle.text();
  expect(body).toContain("@prefix mshape: <https://solid-mortgage-vocab.vercel.app/shapes#>");
  expect(body).toContain("mshape:ZkOperandAnchorShape");

  const jsonld = await fetch(`${baseUrl}/shapes`, { headers: { accept: "application/ld+json" } });
  expect(jsonld.headers.get("content-type")).toBe("application/ld+json");
  expect(JSON.parse(await jsonld.text())["@context"].mshape).toBe(
    "https://solid-mortgage-vocab.vercel.app/shapes#",
  );

  const html = await fetch(`${baseUrl}/shapes`, { headers: { accept: "text/html" } });
  expect(html.headers.get("x-robots-tag")).toBe("noindex");
  expect(await html.text()).toContain('id="BitstringStatusListEntryShape"');

  const refused = await fetch(`${baseUrl}/shapes`, { headers: { accept: "image/png" } });
  expect(refused.status).toBe(406);
});

test("serves the shapes Concord derives from the ontology at /mort/shapes", async () => {
  const turtle = await fetch(`${baseUrl}/mort/shapes`, { headers: { accept: "text/turtle" } });
  expect(turtle.status).toBe(200);
  expect(await turtle.text()).toBe(
    await readFile(path.join(path.dirname(VOCAB_TTL), "mort.shacl.ttl"), "utf8"),
  );
  const html = await fetch(`${baseUrl}/mort/shapes`, { headers: { accept: "text/html" } });
  expect(html.headers.get("x-robots-tag")).toBe("noindex");
  expect(await html.text()).toContain('id="LoanEstimateShape"');
});

test("serves the ontology under the version IRI it declares, and no other version", async () => {
  // tools/lint-iris.mjs does not look these addresses up live, because a release is only
  // deployed once merged. This test is what checks them.
  const source = await readFile(VOCAB_TTL, "utf8");
  const versionIri = /owl:versionIRI <([^>]+)>/.exec(source)?.[1] ?? "";
  const { pathname } = new URL(versionIri);
  const response = await fetch(`${baseUrl}${pathname}`, { headers: { accept: "text/turtle" } });
  expect(response.status).toBe(200);
  expect(await response.text()).toBe(source);
  expect((await fetch(`${baseUrl}/mort/0.0.0`)).status).toBe(404);
});

test("redirects the root path to /mort", async () => {
  const response = await fetch(`${baseUrl}/`, { redirect: "manual" });
  expect([307, 308]).toContain(response.status);
  expect(response.headers.get("location")).toContain("/mort");
});

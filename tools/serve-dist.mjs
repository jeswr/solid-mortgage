#!/usr/bin/env node
// AUTHORED-BY Claude Opus 5.5
/**
 * Serve the assembled `dist/` on loopback with the same redirects, fallbacks and headers as
 * production (`tools/site-routes.mjs`). Used by the root Playwright config and `pnpm preview`.
 *
 * Usage: node tools/serve-dist.mjs [--port <n>] [--dir <dist>]
 * With no port (or 0, or SITE_PORT unset) it picks a free one. It prints `serving http://127.0.0.1:<port>/` once ready.
 */
import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { headersFor, IMMUTABLE, NO_CACHE, ROOT, resolveRequest } from "./site-routes.mjs";

const TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".mp4": "video/mp4",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ttl": "text/turtle; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".vtt": "text/vtt; charset=utf-8",
  ".wasm": "application/wasm",
  ".webmanifest": "application/manifest+json",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

function argument(name, fallback) {
  const index = process.argv.indexOf(name);
  return index === -1 ? fallback : process.argv[index + 1];
}

/**
 * Headers for a 404: a path's immutable caching is for the file it names, so a miss is never
 * cached as immutable (a browser would keep the 404 for a year after the file appears).
 */
export function notFoundHeaders(headers) {
  const result = { ...headers, "Content-Type": "text/plain; charset=utf-8" };
  if (result["Cache-Control"] === IMMUTABLE) result["Cache-Control"] = NO_CACHE;
  return result;
}

/** The player seeks with a single byte range. Ignore malformed or multipart requests. */
function videoRange(value, size) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(value ?? "");
  if (!match || (!match[1] && !match[2])) return undefined;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  return { start, end };
}

export function createSiteServer(distDir) {
  const root = resolve(distDir);
  const exists = (relative) => {
    const full = normalize(join(root, relative));
    if (full !== root && !full.startsWith(root + sep)) return false;
    try {
      return statSync(full).isFile();
    } catch {
      return false;
    }
  };
  return createServer((request, response) => {
    let pathname;
    // Vercel passes the query on when it redirects, so a shared `/?guided=1` keeps its meaning.
    let query = "";
    try {
      const url = new URL(request.url ?? "/", "http://localhost");
      query = url.search;
      pathname = decodeURIComponent(url.pathname);
    } catch {
      response.writeHead(400).end();
      return;
    }
    if (pathname.includes("\0") || pathname.split("/").includes("..")) {
      response.writeHead(400).end();
      return;
    }
    const headers = headersFor(pathname);
    const route = resolveRequest(pathname, exists);
    if (route.redirect) {
      response.writeHead(307, { ...headers, Location: `${route.redirect}${query}` }).end();
      return;
    }
    if (route.file === null) {
      response.writeHead(404, notFoundHeaders(headers));
      response.end("Not found\n");
      return;
    }
    let stat;
    try {
      stat = statSync(join(root, route.file));
    } catch {
      // A slug fallback can name an app that is not built into dist/: answer 404, not a crash.
      response.writeHead(404, notFoundHeaders(headers));
      response.end("Not found\n");
      return;
    }
    const lastModified = new Date(Math.floor(stat.mtimeMs / 1000) * 1000).toUTCString();
    const since = Date.parse(request.headers["if-modified-since"] ?? "");
    if (!Number.isNaN(since) && since >= Date.parse(lastModified)) {
      response.writeHead(304, { ...headers, "Last-Modified": lastModified }).end();
      return;
    }
    const type = TYPES[extname(route.file)] ?? "application/octet-stream";
    const fields = { ...headers, "Content-Type": type, "Last-Modified": lastModified };
    let range;
    if (type === "video/mp4") {
      fields["Accept-Ranges"] = "bytes";
      fields["Content-Length"] = stat.size;
      const validator = request.headers["if-range"];
      if (request.method === "GET" && (!validator || validator === lastModified))
        range = videoRange(request.headers.range, stat.size);
      if (range) {
        const { start, end } = range;
        if (start > end) {
          fields["Content-Range"] = `bytes */${stat.size}`;
          fields["Content-Length"] = 0;
          response.writeHead(416, fields).end();
          return;
        }
        fields["Content-Range"] = `bytes ${start}-${end}/${stat.size}`;
        fields["Content-Length"] = end - start + 1;
      }
    }
    response.writeHead(range ? 206 : 200, fields);
    if (request.method === "HEAD") {
      response.end();
      return;
    }
    const file = createReadStream(join(root, route.file), range);
    response.on("close", () => file.destroy());
    file.on("error", () => response.destroy());
    file.pipe(response);
  });
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = argument("--dir", join(ROOT, "dist"));
  const port = Number(argument("--port", process.env.SITE_PORT ?? "0"));
  const server = createSiteServer(dir);
  server.listen(port, "127.0.0.1", () => {
    const address = server.address();
    console.log(`serving http://127.0.0.1:${address.port}/ from ${dir}`);
  });
}

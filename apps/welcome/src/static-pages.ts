// AUTHORED-BY Claude Opus 5.6
/** Build step: one static HTML file per page in `page-meta.ts`, each with its own link preview. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { PAGE_META, type PageMeta, SITE_NAME, SITE_ORIGIN } from "./page-meta.ts";

const escapeHtml = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

/** Replace exactly one match, so a change to index.html cannot quietly drop a tag. */
function replaceOne(html: string, pattern: RegExp, by: string): string {
  if ((html.match(new RegExp(pattern, "g")) ?? []).length !== 1) {
    throw new Error(`welcome/index.html: expected exactly one ${pattern}`);
  }
  return html.replace(pattern, () => by);
}

/** The built index.html with one page's title, description and preview tags. */
export function pageHtml(index: string, page: PageMeta): string {
  const title = escapeHtml(page.title);
  const description = escapeHtml(page.description);
  const image = `${SITE_ORIGIN}${page.image}`;
  const tags = [
    ["property", "og:type", "website"],
    ["property", "og:site_name", escapeHtml(SITE_NAME)],
    ["property", "og:title", title],
    ["property", "og:description", description],
    ["property", "og:url", `${SITE_ORIGIN}/welcome/${page.path}`],
    ["property", "og:image", image],
    ["property", "og:image:width", "1920"],
    ["property", "og:image:height", "1080"],
    ["property", "og:image:alt", escapeHtml(page.imageAlt)],
    ["name", "twitter:card", "summary_large_image"],
    ["name", "twitter:title", title],
    ["name", "twitter:description", description],
    ["name", "twitter:image", image],
    ["name", "twitter:image:alt", escapeHtml(page.imageAlt)],
  ].map(([kind, name, content]) => `    <meta ${kind}="${name}" content="${content}" />`);
  const described = replaceOne(
    index,
    /<meta name="description" content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${description}" />`,
  );
  return replaceOne(
    described,
    /<title>[^<]*<\/title>/,
    `<title>${title}</title>\n${tags.join("\n")}`,
  );
}

/** Write every page's file into the finished build (`<outDir>/<path>/index.html`). */
export function writeStaticPages(outDir: string): void {
  const index = readFileSync(join(outDir, "index.html"), "utf8");
  for (const page of PAGE_META) {
    const file = join(outDir, page.path, "index.html");
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, pageHtml(index, page));
  }
}

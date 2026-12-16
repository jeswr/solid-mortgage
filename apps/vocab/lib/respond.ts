// AUTHORED-BY Claude Opus 5.5
import { negotiateVocabMediaType, VOCAB_MEDIA_TYPES } from "./negotiate";

/** The three representations of a published hash-namespace document. */
export interface NamespaceArtifacts {
  readonly turtle: string;
  readonly jsonld: string;
  readonly html: string;
}

const SHARED_HEADERS = {
  "cache-control": "public, max-age=3600, stale-while-revalidate=86400",
  vary: "accept",
} as const;

/**
 * Answers a GET for a hash-namespace document (/mort, /shapes) with the
 * representation the Accept header negotiates, or 406. Every IRI in the
 * namespace dereferences to this one document; fragments address the terms.
 */
export function respondWithNamespace(request: Request, artifacts: NamespaceArtifacts): Response {
  const mediaType = negotiateVocabMediaType(request.headers.get("accept"));
  if (mediaType === undefined) {
    return new Response(`Not acceptable. Supported: ${VOCAB_MEDIA_TYPES.join(", ")}\n`, {
      status: 406,
      headers: { ...SHARED_HEADERS, "content-type": "text/plain; charset=utf-8" },
    });
  }
  const representations = {
    "text/turtle": {
      body: artifacts.turtle,
      headers: { "content-type": "text/turtle; charset=utf-8" },
    },
    "application/ld+json": {
      body: artifacts.jsonld,
      headers: { "content-type": "application/ld+json" },
    },
    "text/html": {
      body: artifacts.html,
      headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex" },
    },
  } as const;
  const { body, headers } = representations[mediaType];
  return new Response(body, { status: 200, headers: { ...SHARED_HEADERS, ...headers } });
}

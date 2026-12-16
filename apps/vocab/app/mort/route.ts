import artifacts from "../../generated/vocab-artifacts.json";
import { respondWithNamespace } from "../../lib/respond";

export const dynamic = "force-dynamic";

/**
 * Serves the mort hash namespace document. The namespace is hash-based, so
 * every term IRI dereferences to this one document (no 303 redirects needed);
 * fragment semantics resolve term IRIs to anchors within each representation.
 */
export function GET(request: Request): Response {
  return respondWithNamespace(request, artifacts);
}

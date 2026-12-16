// AUTHORED-BY Claude Opus 5.5
import artifacts from "../../generated/shapes-artifacts.json";
import { respondWithNamespace } from "../../lib/respond";

export const dynamic = "force-dynamic";

/**
 * Serves the mshape hash namespace document: every SHACL shape of
 * packages/data-model/shapes bundled into one document (sm-cni), so each
 * `https://solid-mortgage-vocab.vercel.app/shapes#<Shape>` IRI dereferences.
 */
export function GET(request: Request): Response {
  return respondWithNamespace(request, artifacts);
}

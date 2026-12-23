// AUTHORED-BY Claude Opus 5.6
import releaseShapes from "../../../generated/release-shapes-artifacts.json";
import vocab from "../../../generated/vocab-artifacts.json";
import { respondWithNamespace } from "../../../lib/respond";

export const dynamic = "force-dynamic";

/**
 * Serves the two other documents of the Concord release that /mort publishes: /mort/shapes, the
 * SHACL Concord derives from the ontology, and /mort/<version>, the ontology under the version
 * IRI it declares. Only the current release is served, so another version answers 404.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ document: string }> },
): Promise<Response> {
  const { document } = await params;
  if (document === "shapes") return respondWithNamespace(request, releaseShapes);
  if (document === vocab.version) return respondWithNamespace(request, vocab);
  return new Response("Not found\n", {
    status: 404,
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}

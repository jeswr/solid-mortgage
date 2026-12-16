// AUTHORED-BY Claude Opus 5.5
/**
 * Adversarial fixture for holder-binding tests: take a genuine credential from a holder's pod and
 * have the REAL issuer sign the same claims again about someone else. The result is a validly
 * signed, unexpired, unrevoked credential of the right shape and issuer (the same status entry,
 * the same validity window, the issuer's own key) whose only fault is that it is not about the
 * holder whose pod it sits in. A reader that checks signature, issuer, shape and status but not
 * the subject accepts it; a reader that binds the subject refuses it with `SUBJECT_MISMATCH`.
 */

import type { CredentialKind, IssuedCredential } from "@mortgage/vc-kit";
import { finishIssue } from "@mortgage/vc-kit";
import type { Quad, Term } from "@rdfjs/types";
import { DataFactory, Parser, Store } from "n3";
import type { World } from "../mortgage/world.js";

const CRED = "https://www.w3.org/2018/credentials#";
const SEC_PROOF = "https://w3id.org/security#proof";

export async function resignAbout(
  world: World,
  issuer: Parameters<World["keyFor"]>[0],
  genuine: string,
  credentialId: string,
  kind: CredentialKind,
  otherSubject: string,
): Promise<IssuedCredential> {
  const parsed = new Store(
    new Parser({ baseIRI: credentialId, format: "text/turtle" }).parse(genuine),
  );
  const credential = DataFactory.namedNode(credentialId);
  const [subject, ...more] = parsed.getObjects(credential, `${CRED}credentialSubject`, null);
  if (subject === undefined || more.length > 0 || subject.termType !== "NamedNode") {
    throw new Error("the genuine credential has no single IRI subject");
  }
  const literal = (predicate: string) => {
    const [value] = parsed.getObjects(credential, `${CRED}${predicate}`, null);
    return value === undefined ? undefined : new Date(value.value);
  };
  const validFrom = literal("validFrom");
  const validUntil = literal("validUntil");
  if (validFrom === undefined) throw new Error("the genuine credential has no validFrom");
  const proofs = new Set(parsed.getObjects(credential, SEC_PROOF, null).map((term) => term.value));
  const swap = (term: Term) => (term.equals(subject) ? DataFactory.namedNode(otherSubject) : term);
  const store = new Store();
  for (const quad of parsed as unknown as Iterable<Quad>) {
    if (quad.predicate.value === SEC_PROOF) continue;
    if (proofs.has(quad.subject.value)) continue;
    if (
      quad.subject.equals(credential) &&
      (quad.predicate.value === `${CRED}validFrom` || quad.predicate.value === `${CRED}validUntil`)
    ) {
      continue;
    }
    store.addQuad(
      DataFactory.quad(
        swap(quad.subject) as Quad["subject"],
        quad.predicate,
        swap(quad.object) as Quad["object"],
      ),
    );
  }
  return finishIssue(store, credential, kind, {
    key: await world.keyFor(issuer),
    proofCreated: validFrom,
    validity: { validFrom, ...(validUntil === undefined ? {} : { validUntil }) },
  });
}

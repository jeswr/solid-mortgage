// AUTHORED-BY Claude Opus 5.6
import { MORTGAGE_HOLDER } from "@mortgage/content/mortgage/mount";
import { useSearch } from "wouter";
import { Screen } from "../App.tsx";
import { Field, Loading, OrgBadge, Problem } from "../components/ui.tsx";
import { labelOfPath, longDate, nameOfWebid } from "../explain.ts";
import { isPaper, readPaper } from "../papers.ts";
import { usePodData, useWallet } from "../runtime.tsx";

/** One paper in the vault, field by field, as the holder reads it. */
export function PaperPage({ path }: { path: string }) {
  const { holder } = useWallet();
  if (!isPaper(path) || holder !== MORTGAGE_HOLDER.id)
    return (
      <Screen title="No such document" back={{ href: "/", label: "Home" }}>
        <p>There is no page for that document in this data vault.</p>
      </Screen>
    );
  return <Paper path={path} />;
}

function Paper({ path }: { path: string }) {
  const paper = usePodData((world) => readPaper(world, path), [path]);
  const from = new URLSearchParams(useSearch()).get("from");
  const back =
    from === "documents"
      ? { href: "/documents", label: "Documents" }
      : from === "sharing"
        ? { href: "/sharing", label: "Sharing" }
        : path.startsWith("mortgage/")
          ? { href: "/inbox", label: "Inbox" }
          : { href: "/", label: "Home" };
  return (
    <Screen title={paper.data?.title ?? labelOfPath(path)} back={back}>
      {paper.error !== undefined ? <Problem error={paper.error} /> : null}
      {paper.data === undefined && paper.error === undefined ? <Loading what="the paper" /> : null}
      {paper.data !== undefined ? (
        <section className="card">
          {paper.data.from === undefined ? (
            paper.data.issued === undefined ? null : (
              <p className="muted">{longDate(paper.data.issued)}</p>
            )
          ) : (
            <div className="card-head">
              <OrgBadge webid={paper.data.from} />
              <div>
                <h2>
                  {nameOfWebid(paper.data.from) === "you"
                    ? "Written by you"
                    : `From ${nameOfWebid(paper.data.from)}`}
                </h2>
                {paper.data.issued === undefined ? null : (
                  <p className="muted">{longDate(paper.data.issued)}</p>
                )}
              </div>
            </div>
          )}
          {paper.data.note === undefined ? null : <p>{paper.data.note}</p>}
          <dl className="fields">
            {paper.data.rows.map(([label, value]) => (
              <Field key={`${label}-${value}`} label={label}>
                {value}
              </Field>
            ))}
            <Field label="Where it lives">
              <code>/{path}</code>
            </Field>
          </dl>
        </section>
      ) : null}
    </Screen>
  );
}

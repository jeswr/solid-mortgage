// AUTHORED-BY Claude Opus 5.6
/** "Which of these is about my work?": one link per kind of visitor, on the hero and the list. */
import type { MouseEvent, ReactNode } from "react";
import { ROLES, type Role, searchFor } from "../roles.ts";
import { BankIcon, CountyIcon, PillIcon, ShieldIcon } from "./icons.tsx";

const ICONS: Readonly<Record<string, ReactNode>> = {
  bank: <BankIcon />,
  government: <CountyIcon />,
  health: <PillIcon />,
  insurer: <ShieldIcon />,
};

/** The heading of the demo list, focused when a visitor arrives from the hero. */
export const DEMOS_TITLE_ID = "demos-title";

/**
 * Show a role's demos in place. The address changes with it (so Back works and the list can be
 * shared) and keeps its other parameters: a tour opened by this page's address must stay open.
 */
function show(event: MouseEvent<HTMLAnchorElement>, role: Role | undefined, jump: boolean): void {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const { pathname, search } = window.location;
  window.history.pushState(null, "", `${pathname}${searchFor(role, search)}#demos`);
  if (!jump) return;
  const title = document.getElementById(DEMOS_TITLE_ID);
  title?.focus({ preventScroll: true });
  title?.scrollIntoView();
}

const hrefOf = (role: Role | undefined) => `${import.meta.env.BASE_URL}${searchFor(role)}#demos`;

/** The hero's card: four kinds of visitor, each leading to its demos below. */
export function HeroFinder() {
  return (
    <nav className="finder" aria-labelledby="finder-title">
      <h2 id="finder-title" className="finder__title">
        Find the demo about your work
      </h2>
      <ul className="finder__list">
        {ROLES.map((role) => (
          <li key={role.id}>
            <a href={hrefOf(role)} className="finder__link" onClick={(e) => show(e, role, true)}>
              <span className="finder__icon">{ICONS[role.id]}</span>
              <span className="finder__label">{role.label}</span>{" "}
              <span className="finder__count">
                {role.demos.length === 1 ? "1 demo" : `${role.demos.length} demos`}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** The same choice above the list, with "All demos" and the current one marked. */
export function ListFinder({ current }: { current: Role | undefined }) {
  return (
    <nav className="chips" aria-label="Show demos for">
      <ul>
        {[undefined, ...ROLES].map((role) => (
          <li key={role?.id ?? "all"}>
            <a
              href={hrefOf(role)}
              className="chip"
              aria-current={role?.id === current?.id ? "true" : undefined}
              onClick={(e) => show(e, role, false)}
            >
              {role?.label ?? "All demos"}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Follow a link to a card that the current choice may have hidden: show every demo first. */
export function showCard(event: MouseEvent<HTMLAnchorElement>): void {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const { pathname, search } = window.location;
  const all = searchFor(undefined, search);
  if (all !== search) window.history.replaceState(null, "", `${pathname}${all}`);
}

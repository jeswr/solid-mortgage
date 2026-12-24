// AUTHORED-BY Claude Opus 5.6
/**
 * Where a page opens. The app renders after the browser has looked for the address's `#section`
 * and given up, so a link such as `/welcome/#join` used to open at the top of the home page.
 */
import { useEffect, useRef } from "react";
import { useLocation } from "wouter";

function target(): HTMLElement | null {
  const id = window.location.hash.slice(1);
  return id === "" ? null : document.getElementById(id);
}

/**
 * Bring the address's section into view. Late fonts re-wrap the text above it, so it is placed
 * once more when they have loaded, unless the visitor has already moved.
 */
function openAtSection(section: HTMLElement): () => void {
  section.scrollIntoView();
  let moved = false;
  const stop = () => {
    moved = true;
  };
  const inputs = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
  for (const type of inputs) window.addEventListener(type, stop, { once: true, passive: true });
  document.fonts?.ready.then(() => {
    if (!moved && section.isConnected) section.scrollIntoView();
  });
  return () => {
    stop();
    for (const type of inputs) window.removeEventListener(type, stop);
  };
}

/** On the first render and on every change of page: the address's section, or the top. */
export function useOpenAtSection(): void {
  const [path] = useLocation();
  const shown = useRef<string>(undefined);
  const back = useRef(false);
  // Back and Forward: the browser puts the page where the visitor left it.
  useEffect(() => {
    const onPop = () => {
      back.current = true;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  useEffect(() => {
    const first = shown.current === undefined;
    if (shown.current === path && !first) return;
    shown.current = path;
    const wentBack = back.current;
    back.current = false;
    const section = target();
    if (section !== null) return openAtSection(section);
    if (!first && !wentBack) window.scrollTo(0, 0);
  }, [path]);
}

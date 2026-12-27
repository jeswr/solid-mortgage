// AUTHORED-BY Claude Opus 5.5
/**
 * The field checklist. It is the appraiser's own working state on this device, not pod data, so
 * it lives in `localStorage` (and in memory when storage is unavailable). It starts ticked: by the
 * day of this step the visit is over, and what is left is to sign the report.
 */

import {
  readInspection,
  resetInspection,
  saveInspection,
  watchInspection,
} from "@mortgage/content/mortgage/inspection";
import { onReset } from "@mortgage/pod-runtime";
import { useEffect, useState } from "react";

export function useInspection() {
  const [ticked, setTicked] = useState<boolean[]>(readInspection);
  useEffect(() => onReset(resetInspection), []);
  useEffect(() => watchInspection(setTicked), []);
  return {
    done: ticked.every(Boolean),
    ticked,
    toggle: (index: number) =>
      saveInspection(readInspection().map((value, i) => (i === index ? !value : value))),
  };
}

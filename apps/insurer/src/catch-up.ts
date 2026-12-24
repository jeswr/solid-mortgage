// AUTHORED-BY Claude Opus 5.6
/** Free play: a screen whose step needs earlier ones offers to restart the demo and run them. */
import { mortgageCatchUp } from "@mortgage/content/mortgage/browser";
import { stepsBefore } from "@mortgage/content/mortgage/catch-up";
import { ORGS } from "@mortgage/content/orgs";
import { createCatchUp, createCatchUpNotice } from "@mortgage/demo-kit/react";
import { note, podFetch, ready, resetDemo, setDay } from "@mortgage/pod-runtime";
import { APP } from "./pods.ts";

const control = createCatchUp(
  mortgageCatchUp({ actsAs: ORGS[APP].actsAs, note, podFetch, ready, resetDemo, setDay }),
);

/** True while the earlier steps run: a screen's own button waits for them. */
export const useCatchingUp = () => control.useCatchUp().running;

export const CatchUp = createCatchUpNotice(control, stepsBefore);

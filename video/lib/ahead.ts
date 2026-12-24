// AUTHORED-BY Claude Opus 5.6
/**
 * Which page each paragraph is spoken over. A page takes a second or more to load and draw, so a
 * `step` that opens a paragraph would leave its first words over the previous page. The recorder
 * goes there once the paragraph before has been spoken instead: that wait is in the break between
 * two clips, which post-production fast-forwards (lib/tighten.ts).
 */
import type { Action, Scene, Step } from "./narration.ts";

export interface Cue {
  scene: Scene;
  /** Whether this is the first paragraph of its scene. */
  first: boolean;
  step: Step;
  /** Runs while the paragraph is spoken. */
  during: Action[];
  /** Runs after it, and after any `[pause]`: its own `[then: ...]`, then the next page. */
  after: Action[];
}

export function cues(scenes: Scene[]): Cue[] {
  const list = scenes.flatMap((scene) =>
    scene.steps.map((step, i) => ({
      scene,
      first: i === 0,
      step,
      during: [...step.actions],
      after: [...step.after],
    })),
  );
  list.forEach((cue, i) => {
    const before = list[i - 1];
    if (before && cue.during[0]?.name === "step") before.after.push(cue.during.shift() as Action);
  });
  return list;
}

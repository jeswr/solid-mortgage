// AUTHORED-BY Claude Opus 5.6
/** A page is loaded in the break before the paragraph spoken over it (lib/ahead.ts). */
import { expect, test } from "vitest";
import { cues } from "../lib/ahead.ts";
import { parseNarration } from "../lib/narration.ts";

const names = (list: { name: string; args: string[] }[]) =>
  list.map((a) => [a.name, ...a.args].join(" "));

test("a paragraph's opening step runs at the end of the paragraph before, across scenes too", () => {
  const { scenes } = parseNarration(`## One {#one}

[do: card title]
First words.

[do: step a]
[do: act]
[then: offstage b]
Second words.

## Two {#two}

[do: step c]
[do: act]
[do: step d]
Third words.
`);
  const list = cues(scenes);
  expect(list.map((c) => [c.scene.id, c.first, names(c.during), names(c.after)])).toEqual([
    ["one", true, ["card title"], ["step a"]],
    ["one", false, ["act"], ["offstage b", "step c"]],
    ["two", true, ["act", "step d"], []],
  ]);
  // The script itself is left as written: the check reads it too.
  expect(names(scenes[0]?.steps[1]?.actions ?? [])).toEqual(["step a", "act"]);
});

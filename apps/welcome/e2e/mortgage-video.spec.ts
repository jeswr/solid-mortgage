// AUTHORED-BY GPT-6.3 Astra
import { expect, test } from "@playwright/test";

test("all seven chapter buttons seek the local mortgage recording in both directions", async ({
  page,
}) => {
  await page.goto("./watch/mortgage?tour=off");
  await page.getByRole("button", { name: /Play the narrated video/ }).click();
  const video = page.locator("video");
  await video.evaluate((node: HTMLVideoElement) => {
    node.muted = true;
  });
  const chapters = page.getByRole("button", { name: /Play from chapter/i });
  await expect(chapters).toHaveCount(7);
  for (const index of [1, 6, 5, 4, 3, 2, 0]) {
    await chapters.nth(index).click();
    await expect
      .poll(
        () =>
          video.evaluate((node: HTMLVideoElement, i) => {
            const track = Array.from(node.textTracks).find((t) => t.kind === "chapters");
            const start = track?.cues?.[i]?.startTime;
            if (start === undefined || node.seeking || node.paused || node.readyState < 2)
              return Number.POSITIVE_INFINITY;
            return Math.abs(node.currentTime - start);
          }, index),
        { message: `play chapter ${index + 1} at its recorded cue` },
      )
      .toBeLessThan(2);
  }
});

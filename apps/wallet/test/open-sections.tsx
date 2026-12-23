// AUTHORED-BY Claude Opus 5.6
/**
 * A demo's screens load when first opened (src/sections/index.ts). Open them all once before a
 * file's tests, so each test can look at a screen as soon as it renders it.
 */
import { act, cleanup, render } from "@testing-library/react";
import { memoryLocation } from "wouter/memory-location";
import { App } from "../src/App.tsx";
import { sections } from "../src/sections/index.ts";

const never = new Promise<never>(() => undefined);

export async function openSections(demo?: string): Promise<void> {
  for (const section of sections) {
    if (demo !== undefined && section.demo !== demo) continue;
    const { container } = render(
      <App hook={memoryLocation({ path: `/${section.path}` }).hook} started={never} />,
    );
    while (container.querySelector("h1") === null)
      await act(() => new Promise((resolve) => setTimeout(resolve, 5)));
    cleanup();
  }
}

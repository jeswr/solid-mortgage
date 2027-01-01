// AUTHORED-BY GPT-6.3 Astra
import type { World } from "../mortgage/world.js";

/** Stop the page just before a write. Every other request goes to the real pod. */
export function closeBefore(world: World, path: string): World {
  return {
    ...world,
    fetchAs: (owner) => async (input, init) => {
      const request = new Request(input, init);
      if (
        request.method !== "GET" &&
        request.method !== "HEAD" &&
        new URL(request.url).pathname === `/pods/${path}`
      )
        throw new Error("page closed");
      return world.fetchAs(owner)(input, init);
    },
  };
}

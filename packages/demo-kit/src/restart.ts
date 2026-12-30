// AUTHORED-BY GPT-6.3 Astra
/**
 * A tour restart replaces the page. Free play can also reset the pods, but
 * stays on the page and needs the usual refresh. Local to the outgoing page.
 */
let leaving = false;

export function leavingForRestart(): boolean {
  return leaving;
}

export function setLeavingForRestart(value: boolean): void {
  leaving = value;
}

// AUTHORED-BY Claude Opus 5.6
/**
 * What the wallet shows when a screen cannot open. Each demo's screens are fetched when they are
 * first needed; one that failed to arrive used to empty the whole page, and with it the banner
 * that says the organisation is fictional.
 */
import { Component, type ReactNode } from "react";

export function DidNotOpen() {
  return (
    <main className="content" id="main">
      <section className="card" role="alert">
        <h2>This screen did not open</h2>
        <p>Reload the page to try again.</p>
        <button
          type="button"
          className="button primary wide"
          onClick={() => window.location.reload()}
        >
          Reload
        </button>
      </section>
    </main>
  );
}

/** Keeps a failure inside the device. Moving to another screen (`at`) tries again. */
export class ScreenBoundary extends Component<
  { at: string; children: ReactNode },
  { failedAt?: string }
> {
  override state: { failedAt?: string } = {};

  static getDerivedStateFromError(): { failedAt: string } {
    return { failedAt: "" };
  }

  static getDerivedStateFromProps(
    { at }: { at: string },
    { failedAt }: { failedAt?: string },
  ): { failedAt?: string | undefined } | null {
    if (failedAt === undefined || failedAt === at) return null;
    return { failedAt: failedAt === "" ? at : undefined };
  }

  override render(): ReactNode {
    return this.state.failedAt === undefined ? this.props.children : <DidNotOpen />;
  }
}

// AUTHORED-BY Claude Opus 5.5
import { ORG_SLUGS } from "@mortgage/demo-kit/registry";
import { appUrl } from "@mortgage/demo-kit/urls";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { memoryLocation } from "wouter/memory-location";
import { App } from "../src/App.tsx";
import { EXPLAINER, FOOTER_LINE, HEADLINE, HONESTY_STATEMENT, OPENING } from "../src/copy.ts";
import { DEMOS, FEATURED, JOURNEY_ORDER, SINGLE_ORDER } from "../src/demos.ts";
import { LINKS } from "../src/site.ts";

const at = (path: string) => memoryLocation({ path }).hook;
const missing = async () => false;
const present = async () => true;

vi.mock("../src/guided-tour.ts", () => ({
  mountJourneyLedger: vi.fn(async () => () => undefined),
  openWallet: vi.fn(async () => undefined),
  readGrantsOnRecord: vi.fn(async () => []),
  startFresh: vi.fn(async () => undefined),
}));

// jsdom has no layout, so no scrollIntoView; the browser test checks what is on screen.
Element.prototype.scrollIntoView ??= () => undefined;

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

describe("every route", () => {
  for (const path of [
    "/",
    "/watch/mortgage",
    "/watch/moving-house",
    "/watch/motor-claim",
    "/watch/small-dollar-lending",
    "/watch/business-kyb",
    "/story/mortgage",
    "/honesty",
    "/journey",
    "/nope",
  ]) {
    it(`renders the trust banner and the fictional line on ${path}`, () => {
      render(<App hook={at(path)} probe={missing} />);
      expect(screen.getByRole("note", { name: "Concept demonstration notice" })).toBeTruthy();
      expect(
        screen.getByText("Every organization in these demos is a fictional organization."),
      ).toBeTruthy();
      expect(screen.getByText(FOOTER_LINE)).toBeTruthy();
      expect(screen.getByText(/All organizations and people are fictional\./)).toBeTruthy();
    });
  }
});

describe("home", () => {
  it("leads with the headline and the explainer for data managers", () => {
    render(<App hook={at("/")} probe={missing} />);
    expect(screen.getByRole("heading", { level: 1, name: HEADLINE })).toBeTruthy();
    expect(screen.getByText(OPENING)).toBeTruthy();
    expect(screen.getByText(EXPLAINER)).toBeTruthy();
    expect(screen.getAllByText(/EDMA Solid Community of Practice/).length).toBeGreaterThan(0);
  });

  it("puts the demos straight after the hero", () => {
    const { container } = render(<App hook={at("/")} probe={missing} />);
    const order = [...container.querySelectorAll("main > section")].map((s) => s.id || "hero");
    expect(order).toEqual(["hero", "demos", "solid", "adoption", "apps", "real", "join"]);
  });

  it("explains Solid in four words, after the demos", () => {
    render(<App hook={at("/")} probe={missing} />);
    const primer = document.getElementById("solid") as HTMLElement;
    const terms = [...primer.querySelectorAll("dt")].map((node) => node.textContent);
    expect(terms).toEqual(["Data vault", "Grant", "Credential", "Audit trail"]);
  });

  it("explains write access, the limits of a signature and the status of the protocol", () => {
    render(<App hook={at("/")} probe={missing} />);
    const primer = document.getElementById("solid") as HTMLElement;
    const definition = (term: string) => within(primer).getByText(term).nextElementSibling;
    expect(definition("Grant")?.textContent).toMatch(/write|add records/i);
    expect(definition("Credential")?.textContent).toMatch(/statement|claim/i);
    expect(primer.textContent).toMatch(/draft/i);
    expect(document.getElementById("adoption")?.textContent).not.toMatch(/no new .*integration/i);
  });

  it("does not promise every participant direct access to the borrower's vault", () => {
    render(<App hook={at("/")} probe={missing} />);
    const card = document.getElementById("demo-mortgage");
    expect(card?.textContent).toMatch(/Juniper/);
    expect(card?.textContent).not.toMatch(/Each one asks/);
  });

  // Someone sent to see the mortgage had to scroll past the other demos to find it.
  it("opens the list with the mortgage and its two routes, before every other demo", () => {
    render(<App hook={at("/")} probe={missing} />);
    const cards = within(document.getElementById("demos") as HTMLElement).getAllByRole("article");
    expect(cards[0]?.id).toBe("demo-mortgage");
    const routes = within(cards[0] as HTMLElement)
      .getByRole("list", { name: "Two ways to take the Buying a home demo" })
      .querySelectorAll("a");
    expect(
      [...routes].map((a) => [a.getAttribute("href"), a.lastElementChild?.textContent]),
    ).toEqual([
      ["/welcome/?tour=mortgage&step=welcome", "24 steps, about 16 min"],
      [
        "/welcome/?tour=mortgage&step=welcome&route=short",
        "10 steps, about 7 min, the rest done for you",
      ],
    ]);
  });

  it("puts single interactions before whole journeys, every other demo in one of them", () => {
    render(<App hook={at("/")} probe={missing} />);
    const single = screen.getByRole("list", { name: "Single interactions" });
    const journeys = screen.getByRole("list", { name: "Whole journeys" });
    expect(
      single.compareDocumentPosition(journeys) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    const ids = [single, journeys].flatMap((list) =>
      within(list)
        .getAllByRole("article")
        .map((card) => card.id.replace(/^demo-/, "")),
    );
    expect(ids).toEqual([...SINGLE_ORDER, ...JOURNEY_ORDER]);
    expect([FEATURED, ...ids].sort()).toEqual(DEMOS.map((demo) => demo.id).sort());
  });

  it("gives each card the problem, the difference, the length, and one main and one second action", () => {
    render(<App hook={at("/")} probe={missing} />);
    for (const demo of DEMOS) {
      const card = within(document.getElementById(`demo-${demo.id}`) as HTMLElement);
      expect(card.getByText(demo.today)).toBeTruthy();
      expect(card.getByText(demo.here)).toBeTruthy();
      expect(card.getByText(new RegExp(`^${demo.steps} steps, about \\d+ min$`))).toBeTruthy();
      const main = card.getAllByRole("link", { name: /^Try it yourself/ });
      expect(main).toHaveLength(1);
      expect(main[0]?.textContent).toContain(`Try it yourself: ${demo.title}`);
      expect(main[0]?.className).toMatch(/button--primary|route--full/);
      expect(card.getByRole("link", { name: /^Watch/ }).getAttribute("href")).toBe(
        `/watch/${demo.id}`,
      );
      // The video and its chapters are on the watch page, so the list stays short.
      expect(card.queryByRole("button")).toBeNull();
    }
  });

  it("keeps the mortgage's two ways in on the hero", () => {
    render(<App hook={at("/")} probe={missing} />);
    expect(screen.getByRole("link", { name: "Try the mortgage demo" }).getAttribute("href")).toBe(
      "/welcome/?tour=mortgage&step=welcome",
    );
    expect(screen.getByRole("link", { name: "Take the short version" }).getAttribute("href")).toBe(
      "/welcome/?tour=mortgage&step=welcome&route=short",
    );
  });

  it("shows a visitor the demos about their work, best first, with their part in each", () => {
    render(<App hook={at("/")} probe={missing} />);
    const hero = screen.getByRole("navigation", { name: "Find the demo about your work" });
    const insurer = within(hero).getByRole("link", { name: /^Insurer/ });
    expect(insurer.getAttribute("href")).toBe(`${import.meta.env.BASE_URL}?for=insurer#demos`);
    fireEvent.click(insurer);
    const list = screen.getByRole("list", { name: "Demos for insurers" });
    const cards = within(list).getAllByRole("article");
    expect(cards.map((card) => card.id)).toEqual([
      "demo-motor-claim",
      "demo-moving-house",
      "demo-mortgage",
    ]);
    expect(within(cards[0] as HTMLElement).getByText("Start here")).toBeTruthy();
    expect(screen.getAllByText("Start here")).toHaveLength(1);
    expect(screen.getAllByText("Your part:")).toHaveLength(3);
    expect(screen.queryByRole("list", { name: "Whole journeys" })).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("Showing 3 of 8 demos, for insurers");
    expect(window.location.search).toBe("?for=insurer");
    expect(document.activeElement?.textContent).toBe("Demos for insurers");

    const chips = screen.getByRole("navigation", { name: "Show demos for" });
    const current = () =>
      within(chips)
        .getAllByRole("link")
        .filter((link) => link.getAttribute("aria-current") === "true")
        .map((link) => link.textContent);
    expect(current()).toEqual(["Insurer"]);
    fireEvent.click(within(chips).getByRole("link", { name: "All demos" }));
    expect(current()).toEqual(["All demos"]);
    expect(screen.getAllByRole("article")).toHaveLength(DEMOS.length);
    expect(window.location.search).toBe("");
  });

  it("opens on a role's demos from a shared link, and ignores one it does not know", () => {
    window.history.replaceState(null, "", "/?for=health");
    render(<App hook={at("/")} probe={missing} />);
    expect(screen.getAllByRole("article").map((card) => card.id)).toEqual([
      "demo-medication-handover",
    ]);
    cleanup();
    window.history.replaceState(null, "", "/?for=nobody");
    render(<App hook={at("/")} probe={missing} />);
    expect(screen.getAllByRole("article")).toHaveLength(DEMOS.length);
  });

  it("brings back a card the choice had hidden when the adoption story links to it", () => {
    window.history.replaceState(null, "", "/?for=health");
    render(<App hook={at("/")} probe={missing} />);
    expect(document.getElementById("demo-mortgage")).toBeNull();
    fireEvent.click(screen.getByRole("link", { name: /^Build it for the mortgage/ }));
    expect(document.getElementById("demo-mortgage")).not.toBeNull();
  });

  it("keeps the tour's Start button when a visitor on step 1 uses the finder", () => {
    window.history.replaceState(null, "", "/?tour=mortgage&step=welcome");
    render(<App hook={at("/")} probe={missing} />);
    const chips = screen.getByRole("navigation", { name: "Show demos for" });
    fireEvent.click(within(chips).getByRole("link", { name: "Government" }));
    expect(screen.getAllByRole("article")).toHaveLength(4);
    expect(document.querySelector('[data-tour="tour-start"]')).not.toBeNull();
  });

  it("frames the medication demo as an idealised future flow", () => {
    render(<App hook={at("/")} probe={missing} />);
    const card = document.getElementById("demo-medication-handover") as HTMLElement;
    expect(within(card).getByText("An idealized future flow")).toBeTruthy();
  });

  it("offers the mortgage story first, with Watch and Try it yourself", () => {
    render(<App hook={at("/")} probe={missing} />);
    const first = document.getElementById("demo-mortgage") as HTMLElement;
    expect(within(first).getByRole("heading", { level: 3 }).textContent).toBe("Buying a home");
    expect(
      within(first)
        .getByRole("link", { name: /^Read the story first/ })
        .getAttribute("href"),
    ).toBe("/story/mortgage");
    expect(
      within(first)
        .getByRole("link", { name: /^Watch/ })
        .getAttribute("href"),
    ).toBe("/watch/mortgage");
    expect(
      within(first)
        .getByRole("link", { name: /^Try it yourself/ })
        .getAttribute("href"),
    ).toBe("/welcome/?tour=mortgage&step=welcome");
  });

  it("marks no demo as coming now that every demo is live, and no card says Coming next", () => {
    render(<App hook={at("/")} probe={missing} />);
    expect(DEMOS.filter((demo) => demo.status === "coming")).toEqual([]);
    for (const demo of DEMOS) {
      const card = document.getElementById(`demo-${demo.id}`) as HTMLElement;
      expect(within(card).queryByText("Coming next")).toBeNull();
    }
  });

  it("tells the adoption story: build it for the mortgage, then reuse it", () => {
    render(<App hook={at("/")} probe={missing} />);
    const strip = document.querySelector(".sector-strip") as HTMLElement;
    const labels = [...strip.querySelectorAll(".sector-strip__label")].map((n) => n.textContent);
    expect(labels).toEqual([
      "Build it for the mortgage",
      "Reuse it when the customer moves",
      "Reuse it for a claim",
      "Extend it to new sectors",
    ]);
    for (const link of strip.querySelectorAll("a")) {
      const target = link.getAttribute("href")?.slice(1) ?? "";
      expect(document.getElementById(target)).not.toBeNull();
    }
  });

  it("launches every organisation app in its own colours", () => {
    render(<App hook={at("/")} probe={missing} />);
    const tiles = within(screen.getByRole("list", { name: "Organization apps" })).getAllByRole(
      "link",
    );
    expect(tiles).toHaveLength(ORG_SLUGS.length);
    expect(tiles.map((tile) => tile.getAttribute("href"))).toEqual(ORG_SLUGS.map((s) => appUrl(s)));
    for (const tile of tiles) {
      expect(tile.style.getPropertyValue("--tile-bg")).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });

  it.each(["?guided=1", "?tour=mortgage&step=welcome"])(
    "distinguishes free play from the guided Start link on %s",
    (search) => {
      window.history.replaceState(null, "", `/${search}`);
      render(<App hook={at("/")} probe={missing} />);
      const tiles = within(screen.getByRole("list", { name: "Organization apps" }));
      expect(tiles.getAllByRole("link").map((tile) => tile.getAttribute("href"))).toEqual(
        ORG_SLUGS.map((s) => appUrl(s, "", { tour: "off" })),
      );
      expect(screen.getByRole("link", { name: "Start" }).getAttribute("href")).toBe(
        appUrl("wallet"),
      );
    },
  );

  it("links the feedback page from the join section and every watch page", () => {
    render(<App hook={at("/")} probe={missing} />);
    expect(
      screen.getByRole("link", { name: "Give feedback on the demos" }).getAttribute("href"),
    ).toBe("/feedback/?from=welcome");
    cleanup();
    render(<App hook={at("/watch/motor-claim")} probe={missing} />);
    expect(
      screen.getByRole("link", { name: "Give feedback on this demo" }).getAttribute("href"),
    ).toBe("/feedback/?from=welcome&demo=motor-claim");
  });

  it("links the weekly meeting, the forum and the source", () => {
    render(<App hook={at("/")} probe={missing} />);
    expect(
      screen.getByRole("link", { name: /Register for the weekly meeting/ }).getAttribute("href"),
    ).toBe(LINKS.meeting);
    expect(screen.getByRole("link", { name: /Join the forum/ }).getAttribute("href")).toBe(
      LINKS.forum,
    );
    expect(screen.getAllByRole("link", { name: /source code/i })[0]?.getAttribute("href")).toBe(
      LINKS.source,
    );
    expect(LINKS).toEqual({
      meeting: "https://hub.edmcouncil.org/NC__Event?id=a0lVQ0000061alxYAA",
      forum: "https://edmconnect.edmcouncil.org/solidforum/home",
      source: "https://github.com/jeswr/solid-mortgage",
    });
  });

  it.each(["/", "/journey"])(
    "explains how to check the recurring meeting date on %s",
    async (path) => {
      render(<App hook={at(path)} probe={missing} />);
      const link = await screen.findByRole("link", { name: /Register for the weekly meeting/ });
      const hint = document.getElementById(link.getAttribute("aria-describedby") ?? "");
      expect(hint?.textContent).toMatch(/check the date and time zone.*passed.*forum/i);
      expect(screen.getByRole("link", { name: /Join the forum/ }).getAttribute("href")).toBe(
        LINKS.forum,
      );
    },
  );
});

describe("watch pages", () => {
  it("says what the visitor will see and offers the tour before the video", () => {
    for (const demo of DEMOS) {
      const { container, unmount } = render(<App hook={at(`/watch/${demo.id}`)} probe={missing} />);
      const header = within(container.querySelector(".page__header") as HTMLElement);
      expect(header.getByText(demo.today)).toBeTruthy();
      expect(header.getByText(demo.here)).toBeTruthy();
      expect(header.getByText(demo.youAre)).toBeTruthy();
      expect(header.getByRole("link", { name: "Try it yourself" }).getAttribute("href")).toMatch(
        new RegExp(`tour=${demo.id}&step=`),
      );
      const parties = screen.getByRole("list", { name: `Who takes part in ${demo.title}` });
      expect(within(parties).getAllByRole("listitem")).toHaveLength(demo.parties.length);
      unmount();
    }
  });

  it("says Video coming soon while the recording is missing", async () => {
    render(<App hook={at("/watch/mortgage")} probe={missing} />);
    expect(await screen.findByRole("img", { name: /video coming soon/ })).toBeTruthy();
    expect(document.querySelector("video")).toBeNull();
  });

  it("offers a play button and seekable chapters once the recording exists", async () => {
    render(<App hook={at("/watch/mortgage")} probe={present} />);
    expect(
      (await screen.findAllByRole("button", { name: /Play the narrated video/ }))[0],
    ).toBeTruthy();
    const mortgage = DEMOS[0];
    for (const chapter of mortgage?.chapters ?? []) {
      expect(
        screen.getByRole("button", { name: `Play from chapter: ${chapter.title}` }),
      ).toBeTruthy();
    }
  });

  it("asks for the poster only as the player comes near the viewport", async () => {
    const watched: Array<{ element: Element; callback: IntersectionObserverCallback }> = [];
    class FakeObserver {
      constructor(private readonly callback: IntersectionObserverCallback) {}
      observe(element: Element) {
        watched.push({ callback: this.callback, element });
      }
      disconnect() {}
      unobserve() {}
      takeRecords() {
        return [];
      }
    }
    vi.stubGlobal("IntersectionObserver", FakeObserver);
    try {
      render(<App hook={at("/watch/mortgage")} probe={present} />);
      const buttons = await screen.findAllByRole("button", { name: /Play the narrated video/ });
      expect(document.querySelectorAll("img.poster__image")).toHaveLength(0);
      const first = buttons[0] as HTMLElement;
      const entry = watched.find((w) => w.element === first);
      expect(entry, "the poster is watched").toBeDefined();
      act(() =>
        entry?.callback(
          [{ isIntersecting: true, target: first } as unknown as IntersectionObserverEntry],
          {} as IntersectionObserver,
        ),
      );
      const images = document.querySelectorAll("img.poster__image");
      expect(images).toHaveLength(1);
      expect(images[0]?.getAttribute("src")).toBe(`/video/mortgage/poster.jpg`);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("opens the video in place with captions and preload none", async () => {
    render(<App hook={at("/watch/mortgage")} probe={present} />);
    (await screen.findAllByRole("button", { name: /Play the narrated video/ }))[0]?.click();
    const video = await waitFor(() => {
      const found = document.querySelector("video");
      if (found === null) throw new Error("no video yet");
      return found;
    });
    expect(video.getAttribute("preload")).toBe("none");
    expect(video.getAttribute("poster")).toBe(`/video/mortgage/poster.jpg`);
    const captions = video.querySelector('track[kind="captions"]');
    expect(captions?.getAttribute("src")).toBe(`/video/mortgage/captions.vtt`);
    expect(captions?.hasAttribute("default")).toBe(true);
    expect(video.querySelector("source")?.getAttribute("src")).toBe(`/video/mortgage/video.mp4`);
  });

  it("gives the mortgage video its transcript, chapter by chapter", () => {
    render(<App hook={at("/watch/mortgage")} probe={missing} />);
    const mortgage = DEMOS[0];
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(mortgage?.videoTitle);
    for (const chapter of mortgage?.chapters ?? []) {
      expect(document.getElementById(`chapter-${chapter.id}`)).not.toBeNull();
      expect(chapter.transcript.length).toBeGreaterThan(0);
    }
    expect(screen.getByText(/like holding a twenty up to the light/)).toBeTruthy();
  });

  it("corrects the recorded servicing line beside the player and its transcript", () => {
    render(<App hook={at("/watch/mortgage")} probe={present} />);
    const after = document.getElementById("chapter-after");
    // Keep the transcript faithful to what the original recording actually says.
    expect(after?.textContent).toContain("proof of insurance and payment instruction");
    for (const note of [
      document.querySelector(".watch__about .framing"),
      after?.querySelector('[role="note"]'),
    ]) {
      expect.soft(note?.textContent).toMatch(/correction.*3:16/i);
      expect.soft(note?.textContent).toMatch(/no payment instruction/i);
      expect.soft(note?.textContent).toMatch(/autopay.*off.*separate/i);
    }
  });

  it("gives no demo a Coming next page: every watch page is a live demo's", () => {
    for (const demo of DEMOS) {
      const { unmount } = render(<App hook={at(`/watch/${demo.id}`)} probe={present} />);
      expect(screen.queryByRole("heading", { name: "This demo is being built" })).toBeNull();
      unmount();
    }
  });

  it("answers an unknown demo with not found", () => {
    render(<App hook={at("/watch/no-such-demo")} probe={missing} />);
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeTruthy();
  });
});

describe("honesty and ledger", () => {
  // It said nothing is sent to a server; the feedback page sends what is written there.
  it("does not promise that nothing at all is sent", () => {
    expect(HONESTY_STATEMENT).toContain("only the feedback page does");
  });

  it("says beside the demos that nothing passes from one to another", () => {
    const { container } = render(<App hook={at("/")} />);
    expect(container.querySelector("#demos")?.textContent).toContain(
      "Each demo stands alone and starts from its own fresh copy of the records.",
    );
    expect(container.textContent).not.toContain("The vault that closed Alex's loan");
  });

  it("states what is real and what is simulated in the design's words", () => {
    render(<App hook={at("/honesty")} />);
    expect(screen.getByText(HONESTY_STATEMENT)).toBeTruthy();
    expect(screen.getByRole("table")).toBeTruthy();
    // A header row, then one row per organisation app.
    expect(screen.getAllByRole("row")).toHaveLength(ORG_SLUGS.length + 1);
  });

  it("redirects the old ledger path to /journey", async () => {
    const location = memoryLocation({ path: "/ledger", record: true });
    render(<App hook={location.hook} />);
    await waitFor(() => expect(location.history?.at(-1)).toBe("/journey"));
  });

  it("mounts the journey ledger where the tour's last step points", async () => {
    const { mountJourneyLedger } = await import("../src/guided-tour.ts");
    render(<App hook={at("/journey")} />);
    await waitFor(() => expect(mountJourneyLedger).toHaveBeenCalled());
    expect(document.querySelector('[data-tour="journey-ledger"]')?.id).toBe("journey-ledger");
    const mount = document.querySelector("[data-journey-ledger-mount]");
    expect(mount?.id).toBe("journey-ledger");
    expect(screen.getByRole("heading", { level: 1, name: "Access log" })).toBeTruthy();
  });

  it("leads from the lender's questions to the ones every demo raises", () => {
    render(<App hook={at("/journey")} />);
    const lender = screen.getByRole("region", { name: "Questions a lender asks" });
    const more = within(lender).getByRole("link", { name: /cost, liability, rules/ });
    expect(more.getAttribute("href")).toBe("/questions");
  });

  it("describes a single permission after the first share", async () => {
    const { readGrantsOnRecord } = await import("../src/guided-tour.ts");
    vi.mocked(readGrantsOnRecord).mockResolvedValueOnce([
      { code: "G1", name: "Deliver", state: "active", to: "Ledgerly", when: "Day 1" },
    ]);
    render(<App hook={at("/journey")} />);
    await screen.findByRole("table");
    expect(document.body.textContent).toContain(
      "Alex gave 1 permission. 1 still stands: Ledgerly.",
    );
  });

  it("explains the recorded date for an expired permission", async () => {
    const { readGrantsOnRecord } = await import("../src/guided-tour.ts");
    vi.mocked(readGrantsOnRecord).mockResolvedValueOnce([
      { code: "G1", name: "Deliver", state: "expired", to: "Ledgerly", when: "Day 38" },
    ]);
    render(<App hook={at("/journey")} />);
    await screen.findByRole("table");
    const grants = screen.getByRole("region", { name: "Grants on record in Alex's vault" });
    expect(grants.textContent).toContain("when the wallet marked the permission as expired");
  });

  it("lists the grants on record in Alex's pod, read when the page opens", async () => {
    const { readGrantsOnRecord } = await import("../src/guided-tour.ts");
    vi.mocked(readGrantsOnRecord).mockResolvedValueOnce([
      { code: "G4", name: "Apply", state: "revoked", to: "Juniper", when: "Day 40" },
      { code: "G8", name: "Service", state: "active", to: "Marigold", when: "Day 39" },
    ]);
    render(<App hook={at("/journey")} />);
    const table = await screen.findByRole("table");
    expect(readGrantsOnRecord).toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "Grants on record in Alex's vault" })).toBeTruthy();
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows.map((row) => row.textContent)).toEqual([
      "JuniperApplyWithdrawnDay 40",
      "MarigoldServiceActiveDay 39",
    ]);
    const page = document.querySelector("main") ?? document.body;
    expect(page.textContent).toContain("Alex gave 2 permissions. 1 still stands: Marigold.");
    expect(page.textContent).toContain("Alex has the house");
  });

  // The page can be opened at any step: it must not say the purchase is done before it is.
  it("does not give Alex the house before the loan has closed", async () => {
    const { readGrantsOnRecord } = await import("../src/guided-tour.ts");
    vi.mocked(readGrantsOnRecord).mockResolvedValueOnce(
      ["Ledgerly", "Alder", "Quillon"].map((to, index) => ({
        code: `G${index + 1}`,
        name: "Deliver",
        state: "active" as const,
        to,
        when: "Day 1",
      })),
    );
    render(<App hook={at("/journey")} />);
    await screen.findByRole("table");
    expect(document.body.textContent).toContain("3 still stand: Ledgerly, Alder, and Quillon.");
    expect(document.body.textContent).not.toContain("Alex has the house");
    expect(document.body.textContent).toContain("The mortgage demo ends here");
  });

  it("answers what a lender asks about the loan", async () => {
    render(<App hook={at("/journey")} />);
    const list = (await screen.findByRole("heading", { name: "Questions a lender asks" }))
      .parentElement as HTMLElement;
    expect(list.querySelectorAll("details").length).toBeGreaterThanOrEqual(5);
    // By then Castellan's own access has ended, so a link to its button would show a refusal.
    expect(list.querySelectorAll("details a")).toHaveLength(0);
  });

  it("gives a lender a direct route to five operational answers", async () => {
    render(<App hook={at("/journey")} />);
    const region = await screen.findByRole("region", { name: "Questions a lender asks" });
    expect(
      screen.getByRole("link", { name: /questions a lender asks/i }).getAttribute("href"),
    ).toBe("#lender-questions");
    const answers = [...region.querySelectorAll("details p")].map((p) => p.textContent);
    expect(answers).toHaveLength(5);
    expect(answers[0]).toMatch(/accurate|accuracy/);
    expect(answers[0]).toMatch(/revok|status/);
    expect(answers[1]).toMatch(/investor/i);
    expect(answers[1]).toMatch(/vendor|supplier|source/);
    expect(answers[2]).toMatch(/hold|pause/);
    expect(answers[2]).toMatch(/participating|voluntary|chooses/);
    expect(answers[3]).toMatch(/incomplete/);
    expect(answers[3]).toMatch(/withdraw/);
    expect(answers[4]).toMatch(/adverse action/i);
    expect(answers[4]).toMatch(/reasons/);
    expect(answers[4]).toMatch(/dispute/);
    expect(answers[4]).toMatch(/30 days/);
    expect(answers[4]).toMatch(/score.*(range|factors)/i);
    expect(answers[4]).toMatch(/60 days.*30 days/i);
    expect(answers[4]).toMatch(/equal credit|nondiscrimination/i);
    expect(answers[4]).toMatch(
      /bureau did not (?:decide|make the decision).*cannot give.*reasons/i,
    );
    expect(answers[4]).toMatch(/at least 25 months after (?:the )?notice/i);
  });

  it("distinguishes notice of a decision from a written request for missing information", async () => {
    render(<App hook={at("/journey")} />);
    const region = await screen.findByRole("region", { name: "Questions a lender asks" });
    const answer = region.querySelectorAll("details p")[3]?.textContent;
    expect(answer).toMatch(/30 days.*(notify|tell).*decision/i);
    expect(answer).toMatch(/writ.*reasonable.*(stop considering|no further consideration)/i);
  });

  it("lists who to contact for a denial, the reasons and the credit report", async () => {
    render(<App hook={at("/journey")} />);
    const region = await screen.findByRole("region", { name: "Questions a lender asks" });
    const answer = region.querySelectorAll("details p")[4]?.textContent;
    expect(answer).toMatch(/name.*address.*(agency|regulator)/i);
    expect(answer).toMatch(/reasons.*60 days.*name, address and phone/i);
    expect(answer).toMatch(/bureau.*toll-free/i);
  });

  it("shows no grants table when the pod has no grant on record", async () => {
    const { readGrantsOnRecord } = await import("../src/guided-tour.ts");
    render(<App hook={at("/journey")} />);
    await waitFor(() => expect(readGrantsOnRecord).toHaveBeenCalled());
    expect(screen.queryByRole("table")).toBeNull();
  });
});

describe("the guided tour", () => {
  it("waits for one wallet handoff when Start is pressed twice", async () => {
    const { openWallet } = await import("../src/guided-tour.ts");
    window.history.replaceState(null, "", "/?guided=1");
    render(<App hook={at("/")} probe={missing} />);
    const start = screen.getByRole("link", { name: "Start" });
    expect(fireEvent.click(start)).toBe(false);
    expect(fireEvent.click(start)).toBe(false);
    expect(start.getAttribute("aria-busy")).toBe("true");
    await waitFor(() => expect(openWallet).toHaveBeenCalledTimes(1));
    expect(openWallet).toHaveBeenCalledWith(new URL(appUrl("wallet"), location.href).href, window);
  });

  it("restarts the demo before a plain click on Try it yourself follows the link", async () => {
    const { startFresh } = await import("../src/guided-tour.ts");
    render(<App hook={at("/")} probe={missing} />);
    const first = document.getElementById("demo-mortgage") as HTMLElement;
    const link = within(first).getByRole("link", { name: /^Try it yourself/ });
    const modified = new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true });
    link.addEventListener("click", (event) => event.preventDefault(), { once: true });
    link.dispatchEvent(modified);
    expect(startFresh).not.toHaveBeenCalled();
    link.click();
    await waitFor(() => expect(startFresh).toHaveBeenCalledTimes(1));
    expect(vi.mocked(startFresh).mock.calls[0]?.[0]).toMatch(
      /\/welcome\/\?tour=mortgage&step=welcome$/,
    );
    expect(link.getAttribute("aria-busy")).toBe("true");
  });

  it("keeps the visitor at the link and offers a retry if fresh records cannot be loaded", async () => {
    const { startFresh } = await import("../src/guided-tour.ts");
    vi.mocked(startFresh).mockClear().mockRejectedValueOnce(new Error("storage full"));
    render(<App hook={at("/")} probe={missing} />);
    const card = document.getElementById("demo-moving-house") as HTMLElement;
    const link = within(card).getByRole("link", { name: /^Try it yourself/ });
    link.click();
    link.click();
    const alert = await within(card).findByRole("alert");
    expect(alert.textContent).toMatch(/fresh records.*try again/i);
    expect(startFresh).toHaveBeenCalledTimes(1);
    expect(link.hasAttribute("aria-busy")).toBe(false);
    link.click();
    await waitFor(() => expect(startFresh).toHaveBeenCalledTimes(2));
    expect(within(card).queryByRole("alert")).toBeNull();
  });

  it("shows the Start button of step 1 only on a page the tour opened", () => {
    render(<App hook={at("/")} probe={missing} />);
    expect(document.querySelector('[data-tour="tour-start"]')).toBeNull();
    cleanup();
    window.history.replaceState(null, "", "/?tour=mortgage&step=welcome");
    render(<App hook={at("/")} probe={missing} />);
    const start = document.querySelector('[data-tour="tour-start"]');
    expect(start?.textContent).toBe("Start");
    expect(start?.getAttribute("href")).toBe("/wallet/");
  });
});

it("counts the same parties as the access log and identifies who delivers Alex's appraisal", () => {
  render(<App hook={at("/story/mortgage")} probe={missing} />);
  const lead = document.querySelector(".page__lead")?.textContent;
  expect(lead).toMatch(/11 (?:fictional )?organizations/);
  expect(lead).toMatch(/Cairn/);
  expect(lead).not.toMatch(/each organization asks/i);
  const processing = screen.getByRole("heading", { name: "Processing" }).closest("li");
  expect(processing?.textContent).toMatch(/Juniper .*copy/i);
  const takeaways = screen.getByRole("heading", { name: "What to look for" }).closest("section");
  expect(takeaways?.textContent).not.toMatch(/on the right of every|each grant .*end date/i);
});

it("explains what connecting the servicer shares and leaves autopay to Alex", () => {
  render(<App hook={at("/story/mortgage")} probe={missing} />);
  const stage = screen.getByRole("heading", { name: "After closing" }).closest("li");
  expect(stage?.textContent).toMatch(/autopay.*(separate|off)/i);
  const party = screen.getByRole("heading", { name: "Marigold Loan Servicing" }).closest("li");
  const saw = party?.querySelectorAll("dd")[1]?.textContent;
  expect(saw).toMatch(/contact details.*insurance/i);
  expect(saw).not.toMatch(/payment instruction|mandate/i);
  expect(party?.textContent).toMatch(/escrow statement/i);
  expect(party?.textContent).toMatch(/autopay.*(separate|off)/i);
});

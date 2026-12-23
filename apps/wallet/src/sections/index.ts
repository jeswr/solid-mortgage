// AUTHORED-BY Claude Opus 5.5
/**
 * Section registry. A demo other than the mortgage adds screens to an existing app only under
 * src/sections/<demo>/ and registers them here (build-plan.md §2).
 */
import type { HolderId } from "@mortgage/demo-kit/registry";
import { type ComponentType, lazy } from "react";
import type { IconName } from "../components/Icon.tsx";

// Each demo's screens load on that demo's pages only, so none adds to the first load of the
// wallet's other screens (acceptance test 15).
const kyb = () => import("./business-kyb/BusinessKyb.tsx");
const KybHome = lazy(() => kyb().then((m) => ({ default: m.KybHome })));
const KybLedger = lazy(() => kyb().then((m) => ({ default: m.KybLedger })));
const KybProve = lazy(() => kyb().then((m) => ({ default: m.KybProve })));
const KybRequests = lazy(() => kyb().then((m) => ({ default: m.KybRequests })));
const KybSharing = lazy(() => kyb().then((m) => ({ default: m.KybSharing })));

const medication = () => import("./medication-handover/Medication.tsx");
const MedHealth = lazy(() => medication().then((m) => ({ default: m.MedHealth })));
const MedLedger = lazy(() => medication().then((m) => ({ default: m.MedLedger })));
const MedRequests = lazy(() => medication().then((m) => ({ default: m.MedRequests })));
const MedSharedWithMe = lazy(() => medication().then((m) => ({ default: m.MedSharedWithMe })));
const MedSharing = lazy(() => medication().then((m) => ({ default: m.MedSharing })));

const motorClaim = () => import("./motor-claim/MotorClaim.tsx");
const MotorClaimFile = lazy(() => motorClaim().then((m) => ({ default: m.MotorClaimFile })));
const MotorClaimRequests = lazy(() =>
  motorClaim().then((m) => ({ default: m.MotorClaimRequests })),
);
const MotorClaimSeen = lazy(() => motorClaim().then((m) => ({ default: m.MotorClaimSeen })));
const MotorClaimSharing = lazy(() => motorClaim().then((m) => ({ default: m.MotorClaimSharing })));

const movingHouse = () => import("./moving-house/MovingHouse.tsx");
const MovingAddress = lazy(() => movingHouse().then((m) => ({ default: m.MovingAddress })));
const MovingHome = lazy(() => movingHouse().then((m) => ({ default: m.MovingHome })));
const MovingLedger = lazy(() => movingHouse().then((m) => ({ default: m.MovingLedger })));
const MovingReaders = lazy(() => movingHouse().then((m) => ({ default: m.MovingReaders })));
const MovingSharing = lazy(() => movingHouse().then((m) => ({ default: m.MovingSharing })));
const MovingWho = lazy(() => movingHouse().then((m) => ({ default: m.MovingWho })));

const reusableKyc = () => import("./reusable-kyc/ReusableKyc.tsx");
const KycConsent = lazy(() => reusableKyc().then((m) => ({ default: m.KycConsent })));
const KycHome = lazy(() => reusableKyc().then((m) => ({ default: m.KycHome })));
const KycLedger = lazy(() => reusableKyc().then((m) => ({ default: m.KycLedger })));

const loan = () => import("./small-business-loan/SmallBusinessLoan.tsx");
const LoanHome = lazy(() => loan().then((m) => ({ default: m.LoanHome })));
const LoanLedger = lazy(() => loan().then((m) => ({ default: m.LoanLedger })));
const LoanRequests = lazy(() => loan().then((m) => ({ default: m.LoanRequests })));
const LoanSharing = lazy(() => loan().then((m) => ({ default: m.LoanSharing })));

const lending = () => import("./small-dollar-lending/Lending.tsx");
const LendingHome = lazy(() => lending().then((m) => ({ default: m.LendingHome })));
const LendingLedger = lazy(() => lending().then((m) => ({ default: m.LendingLedger })));
const LendingProve = lazy(() => lending().then((m) => ({ default: m.LendingProve })));
const LendingSharing = lazy(() => lending().then((m) => ({ default: m.LendingSharing })));

export interface AppSection {
  /** The demo that owns this section, e.g. "moving-house". */
  demo: string;
  /** Path inside the app, without the app's base, e.g. "moving/notify". */
  path: string;
  title: string;
  Component: ComponentType;
}

export const sections: readonly AppSection[] = [
  { Component: MovingHome, demo: "moving-house", path: "moving", title: "Your address" },
  {
    Component: MovingAddress,
    demo: "moving-house",
    path: "moving/address",
    title: "Change address",
  },
  { Component: MovingWho, demo: "moving-house", path: "moving/who", title: "Who should know" },
  {
    Component: MovingReaders,
    demo: "moving-house",
    path: "moving/readers",
    title: "Who has read it",
  },
  {
    Component: MovingSharing,
    demo: "moving-house",
    path: "moving/sharing",
    title: "Who can read it",
  },
  { Component: MovingLedger, demo: "moving-house", path: "moving/ledger", title: "Access log" },
  {
    Component: LendingHome,
    demo: "small-dollar-lending",
    path: "lending",
    title: "Your data vault",
  },
  {
    Component: LendingProve,
    demo: "small-dollar-lending",
    path: "lending/prove",
    title: "Prove to two lenders",
  },
  {
    Component: LendingSharing,
    demo: "small-dollar-lending",
    path: "lending/sharing",
    title: "Who has access",
  },
  {
    Component: LendingLedger,
    demo: "small-dollar-lending",
    path: "lending/ledger",
    title: "Access log",
  },
  { Component: KybHome, demo: "business-kyb", path: "kyb", title: "Northwind" },
  { Component: KybRequests, demo: "business-kyb", path: "kyb/requests", title: "Requests" },
  { Component: KybProve, demo: "business-kyb", path: "prove/kyb", title: "Prove ownership" },
  { Component: KybSharing, demo: "business-kyb", path: "kyb/sharing", title: "Who has access" },
  { Component: KybLedger, demo: "business-kyb", path: "kyb/ledger", title: "Access log" },
  { Component: MedHealth, demo: "medication-handover", path: "health", title: "Health" },
  {
    Component: MedRequests,
    demo: "medication-handover",
    path: "health/requests",
    title: "Health requests",
  },
  {
    Component: MedSharing,
    demo: "medication-handover",
    path: "health/sharing",
    title: "Who can see it",
  },
  {
    Component: MedSharedWithMe,
    demo: "medication-handover",
    path: "health/shared",
    title: "Shared with me",
  },
  {
    Component: MedLedger,
    demo: "medication-handover",
    path: "health/ledger",
    title: "Access log",
  },
  { Component: LoanHome, demo: "small-business-loan", path: "loan", title: "Northwind's loan" },
  {
    Component: LoanRequests,
    demo: "small-business-loan",
    path: "loan/requests",
    title: "Requests",
  },
  {
    Component: LoanSharing,
    demo: "small-business-loan",
    path: "loan/sharing",
    title: "Who has access",
  },
  {
    Component: LoanLedger,
    demo: "small-business-loan",
    path: "loan/ledger",
    title: "Access log",
  },
  { Component: MotorClaimFile, demo: "motor-claim", path: "claim", title: "Car claim" },
  { Component: MotorClaimRequests, demo: "motor-claim", path: "claim/requests", title: "Requests" },
  { Component: MotorClaimSeen, demo: "motor-claim", path: "claim/seen", title: "Who saw what" },
  {
    Component: MotorClaimSharing,
    demo: "motor-claim",
    path: "claim/sharing",
    title: "Access to your claim",
  },
  { Component: KycHome, demo: "reusable-kyc", path: "kyc", title: "Verified identity" },
  { Component: KycConsent, demo: "reusable-kyc", path: "kyc/consent", title: "One-time request" },
  { Component: KycLedger, demo: "reusable-kyc", path: "kyc/ledger", title: "Access log" },
];

/** One entry of the bottom menu. */
export interface Tab {
  /** Path inside the app, e.g. "/kyb/requests". */
  href: string;
  /** At most ten characters: five tabs share 390 px. */
  label: string;
  icon: IconName;
  /** A proving page is served cross-origin isolated, so it is reached by a full page load. */
  load?: true;
}

/** Alex's mortgage: every screen that belongs to no other demo. */
export const MORTGAGE_TABS: readonly Tab[] = [
  { href: "/", icon: "home", label: "Home" },
  { href: "/documents", icon: "cards", label: "Documents" },
  { href: "/requests", icon: "bell", label: "Requests" },
  { href: "/sharing", icon: "key", label: "Sharing" },
  { href: "/inbox", icon: "tray", label: "Inbox" },
];

/** Each other demo's bottom menu, made of its own screens. The first is where the demo starts. */
export const DEMO_TABS: Readonly<Record<string, readonly Tab[]>> = {
  "business-kyb": [
    { href: "/kyb", icon: "cards", label: "Records" },
    { href: "/kyb/requests", icon: "bell", label: "Requests" },
    { href: "/prove/kyb", icon: "seal", label: "Prove", load: true },
    { href: "/kyb/sharing", icon: "key", label: "Access" },
    { href: "/kyb/ledger", icon: "list", label: "Log" },
  ],
  "medication-handover": [
    { href: "/health", icon: "pill", label: "Medicines" },
    { href: "/health/requests", icon: "bell", label: "Requests" },
    { href: "/health/sharing", icon: "key", label: "Access" },
    { href: "/health/ledger", icon: "list", label: "Log" },
  ],
  "motor-claim": [
    { href: "/claim", icon: "car", label: "Claim" },
    { href: "/claim/requests", icon: "bell", label: "Requests" },
    { href: "/claim/seen", icon: "eye", label: "Who saw" },
    { href: "/claim/sharing", icon: "check", label: "Access" },
  ],
  "moving-house": [
    { href: "/moving", icon: "pin", label: "Address" },
    { href: "/moving/who", icon: "people", label: "Tell" },
    { href: "/moving/readers", icon: "eye", label: "Readers" },
    { href: "/moving/sharing", icon: "key", label: "Access" },
    { href: "/moving/ledger", icon: "list", label: "Log" },
  ],
  "reusable-kyc": [
    { href: "/kyc", icon: "shield", label: "Identity" },
    { href: "/kyc/ledger", icon: "list", label: "Log" },
  ],
  "small-business-loan": [
    { href: "/loan", icon: "document", label: "Loan" },
    { href: "/loan/requests", icon: "bell", label: "Requests" },
    { href: "/loan/sharing", icon: "key", label: "Access" },
    { href: "/loan/ledger", icon: "list", label: "Log" },
  ],
  "small-dollar-lending": [
    { href: "/lending", icon: "cards", label: "Records" },
    { href: "/lending/prove", icon: "seal", label: "Prove", load: true },
    { href: "/lending/sharing", icon: "key", label: "Access" },
    { href: "/lending/ledger", icon: "list", label: "Log" },
  ],
};

const within = (page: string, path: string) => path === page || path.startsWith(`${page}/`);

/**
 * The bottom menu of the page at `path`: its demo's own, the mortgage's on every other page. In
 * the medication handover the menu is Rosa's; Alex, her carer, has the one screen she shares.
 */
export function tabsFor(path: string, holder: HolderId): readonly Tab[] {
  const demo = sections.find((section) => within(`/${section.path}`, path))?.demo;
  if (demo === undefined) return MORTGAGE_TABS;
  if (demo === "medication-handover" && holder !== "rosa") return [];
  return DEMO_TABS[demo] ?? [];
}

/** The tab the page at `path` sits under: the one with the longest path that contains it. */
export function currentTab(tabs: readonly Tab[], path: string): Tab | undefined {
  return tabs
    .filter((tab) => (tab.href === "/" ? path === "/" : within(tab.href, path)))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

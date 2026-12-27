// AUTHORED-BY Claude Opus 5.6
/**
 * The demo finder: who a visitor is, and which demos are about their work. A role is one `?for=`
 * value on the welcome page, so a filtered list can be shared as a link
 * (`/welcome/?for=insurer#demos`).
 */
import { type Demo, demoById } from "./demos.ts";

export interface RoleDemo {
  demo: string;
  /** What this visitor's kind of organisation does in the demo: only what its tour shows. */
  part: string;
}

export interface Role {
  /** The `?for=` value. */
  id: string;
  /** The finder's link text. */
  label: string;
  /** The list's heading: "Demos for <plural>". */
  plural: string;
  /** Best first: the first one is marked "Start here". */
  demos: readonly RoleDemo[];
}

export const ROLES: readonly Role[] = [
  {
    id: "bank",
    label: "Bank or lender",
    plural: "banks and lenders",
    demos: [
      {
        demo: "reusable-kyc",
        part: "sign what you checked about a customer, or rely on another bank's checks.",
      },
      {
        demo: "mortgage",
        part: "take the application, order the services, disclose, close and sell the loan.",
      },
      {
        demo: "business-kyb",
        part: "run due diligence on a company and hear when its owners change.",
      },
      {
        demo: "small-dollar-lending",
        part: "quote from a proof, then decide on the score alone or with cash flow.",
      },
      {
        demo: "small-business-loan",
        part: "assess a loan from live cash flow and test its conditions each quarter.",
      },
    ],
  },
  {
    id: "insurer",
    label: "Insurer",
    plural: "insurers",
    demos: [
      {
        demo: "motor-claim",
        part: "check cover, write the damage report, approve the estimate and settle.",
      },
      { demo: "moving-house", part: "read the new address and update the car policy." },
      {
        demo: "mortgage",
        part: "quote home cover from the property record and send evidence of insurance once.",
      },
    ],
  },
  {
    id: "health",
    label: "Clinic or pharmacy",
    plural: "clinics and pharmacies",
    demos: [
      {
        demo: "medication-handover",
        part: "sign discharge changes, check before dispensing, or stop a duplicate.",
      },
    ],
  },
  {
    id: "government",
    label: "Government",
    plural: "government",
    demos: [
      {
        demo: "moving-house",
        part: "reissue a driver's license and update the property tax address.",
      },
      {
        demo: "business-kyb",
        part: "as the business register, sign who a company is and who owns it.",
      },
      {
        demo: "mortgage",
        part: "record the deed. The land register stays public and outside the vault.",
      },
      { demo: "small-business-loan", part: "as the revenue department, sign a tax clearance." },
    ],
  },
];

/** The role a `?for=` query names, if any. */
export function roleFrom(search: string): Role | undefined {
  const id = new URLSearchParams(search).get("for");
  return ROLES.find((role) => role.id === id);
}

/** The query that shows a role's demos (all of them without one), keeping every other parameter. */
export function searchFor(role: Role | undefined, search = ""): string {
  const query = new URLSearchParams(search);
  if (role === undefined) query.delete("for");
  else query.set("for", role.id);
  const text = query.toString();
  return text === "" ? "" : `?${text}`;
}

/** A role's demos in order, each with that role's part in it. */
export function demosFor(role: Role): ReadonlyArray<{ demo: Demo; part: string }> {
  return role.demos.flatMap(({ demo: id, part }) => {
    const demo = demoById(id);
    return demo === undefined ? [] : [{ demo, part }];
  });
}

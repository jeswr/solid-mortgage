// AUTHORED-BY Claude Opus 5.5
import { ORGS } from "@mortgage/content/orgs";

/** Marlow County's registry record (fictional county). */
export const org = ORGS.county;

/** The Treasurer's office, the county's other office in these demos (`moving/`). */
export const treasurer = {
  ...org,
  product: "Office of the County Treasurer",
  title: "Marlow County Treasurer",
};

/** Who works at the Treasurer's screen: a fictional member of staff. */
export const TREASURER_CLERK = { name: "Denise Falk", role: "tax clerk, Treasurer's office" };

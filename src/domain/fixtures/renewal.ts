import type { SyntheticNotice } from "../notice";

export const renewalNotice = Object.freeze({
  sourceId: "synthetic.community-support.renewal.v1",
  kind: "synthetic",
  title: "Community support renewal",
  issuer: "Fictional Community Support Office",
  text: "To renew your community support, return the renewal form by 15 March 2027.\n\nIf your address has changed, include a copy of your new proof of address with the form.",
} satisfies SyntheticNotice);

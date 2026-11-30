/** A versioned, authored fixture. This type alone never authorizes transmission. */
export interface SyntheticNotice {
  readonly sourceId: string;
  readonly kind: "synthetic";
  readonly title: string;
  readonly issuer: string;
  readonly text: string;
}

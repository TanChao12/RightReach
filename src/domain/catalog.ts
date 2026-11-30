import { renewalNotice } from "./fixtures/renewal";
import type { SyntheticNotice } from "./notice";

export const samples: readonly SyntheticNotice[] = Object.freeze([
  renewalNotice,
  Object.freeze({
    kind: "synthetic",
    sourceId: "scholarship-v1",
    title: "Learning grant application",
    issuer: "Fictional Learning Fund",
    text: "Send the scholarship form and a copy of your enrolment letter by 20 April 2027. If you study part time, attach your course timetable. Keep the original letter.",
  } as const),
  Object.freeze({
    kind: "synthetic",
    sourceId: "missing-document-v1",
    title: "Missing proof of enrolment",
    issuer: "Fictional Community Support Office",
    text: "Your file is missing proof of enrolment. Send a copy of your enrolment letter before your next review. If the letter is unavailable, ask the office about alternatives. A review date has not been set.",
  } as const),
]);
export const fieldChoices = Object.freeze({
  "field-enrolment": "Selected requirement: provide proof of enrolment.",
  "field-address": "Selected requirement: provide proof of address.",
});
export function publicText(id: string) {
  if (typeof id !== "string") throw new Error("Invalid source identifier.");
  const sample = samples.find((item) => item.sourceId === id);
  if (sample) return sample.text;
  if (Object.hasOwn(fieldChoices, id))
    return fieldChoices[id as keyof typeof fieldChoices];
  throw new Error("Unknown public source.");
}

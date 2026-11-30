import { renewalNotice } from "../domain/fixtures/renewal";
import { publicText } from "../domain/catalog";
import { actionPrompt } from "../domain/extraction";

export type CloudMode = "cloud" | "prefer";
export const samplePrompt = [
  "Summarize this fictional renewal notice in one plain-English sentence. Keep the deadline and any condition.",
  renewalNotice.text,
].join("\n\n");

// The pinned GoogleAIBackend serializes these empty defaults before contents.
// A real-SDK test compares the captured HTTP body to this exact string.
function bodyFor(prompt: string, structured: boolean) {
  return JSON.stringify({
    generationConfig: structured
      ? { responseMimeType: "application/json" }
      : {},
    safetySettings: [],
    contents: [{ role: "user", parts: [{ text: prompt }] }],
  });
}
function promptFor(source: string) {
  return source === "diagnostic"
    ? samplePrompt
    : actionPrompt(source, publicText(source));
}

export interface SampleReview {
  readonly source: string;
  readonly mode: CloudMode;
  readonly cloudModel: string;
  readonly body: string;
}

const reviews = new WeakSet<SampleReview>();
const approved = new WeakSet<SampleReview>();
declare const approval: unique symbol;
export type ApprovedSample = SampleReview & { readonly [approval]: true };

export function reviewSample(
  mode: CloudMode,
  cloudModel: string,
  source = "diagnostic",
): SampleReview {
  if (mode !== "cloud" && mode !== "prefer")
    throw new Error("Unknown cloud mode.");
  const review = Object.freeze({
    mode,
    cloudModel,
    source,
    body: bodyFor(promptFor(source), source !== "diagnostic"),
  });
  reviews.add(review);
  return review;
}

export function approveSample(review: SampleReview): ApprovedSample {
  if (!reviews.delete(review))
    throw new Error("Review the current sample again.");
  approved.add(review);
  return review as ApprovedSample;
}

export function cancelReview(review: SampleReview) {
  reviews.delete(review);
  approved.delete(review);
}

export function consumeApproval(
  review: ApprovedSample,
  mode: CloudMode,
  model: string,
) {
  if (
    !approved.delete(review) ||
    review.mode !== mode ||
    review.cloudModel !== model ||
    review.body !==
      bodyFor(promptFor(review.source), review.source !== "diagnostic")
  )
    throw new Error("Review the current sample again.");
  return promptFor(review.source);
}

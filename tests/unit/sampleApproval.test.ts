import { describe, expect, it } from "vitest";
import {
  approveSample,
  cancelReview,
  consumeApproval,
  reviewSample,
  type ApprovedSample,
} from "../../src/privacy/sampleApproval";

describe("fixed sample approval", () => {
  it("rejects an edited copy, an unapproved review and a cancelled review", () => {
    const review = reviewSample("cloud", "test-model");
    expect(() => approveSample({ ...review, body: "other" })).toThrow();
    expect(() =>
      consumeApproval(review as ApprovedSample, "cloud", "test-model"),
    ).toThrow();
    cancelReview(review);
    expect(() => approveSample(review)).toThrow();
  });
  it("binds one dispatch to the reviewed model and mode", () => {
    const grant = () => approveSample(reviewSample("prefer", "test-model"));
    expect(() => consumeApproval(grant(), "cloud", "test-model")).toThrow();
    expect(() => consumeApproval(grant(), "prefer", "other")).toThrow();
    const approved = grant();
    consumeApproval(approved, "prefer", "test-model");
    expect(() => consumeApproval(approved, "prefer", "test-model")).toThrow();
  });
});

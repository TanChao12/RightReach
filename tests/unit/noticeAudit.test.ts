import { expect, it } from "vitest";
import { samples } from "../../src/domain/catalog";
import { parsePlan } from "../../src/domain/extraction";

it.each([
  [
    samples[0]!,
    "Return the renewal form",
    "15 March 2027",
    "If your address has changed",
    "",
    [
      "To renew your community support, return the renewal form by 15 March 2027.",
      "If your address has changed, include a copy of your new proof of address with the form.",
    ],
  ],
  [
    samples[1]!,
    "Send the scholarship form",
    "20 April 2027",
    "If you study part time",
    "",
    [
      "Send the scholarship form and a copy of your enrolment letter by 20 April 2027.",
      "If you study part time, attach your course timetable.",
    ],
  ],
  [
    samples[2]!,
    "Send proof of enrolment",
    "next review",
    "If the letter is unavailable",
    "A review date has not been set.",
    [
      "Send a copy of your enrolment letter before your next review.",
      "If the letter is unavailable, ask the office about alternatives.",
    ],
  ],
] as const)(
  "validates source-backed fields for %j",
  (sample, label, deadline, condition, uncertain, [action, supporting]) => {
    const output = {
      title: sample.title,
      summary: `Next step: ${label}.`,
      items: [
        {
          kind: "action",
          label,
          sourceId: sample.sourceId,
          quote: action,
          deadline,
          condition: null,
        },
        {
          kind: sample === samples[2] ? "action" : "document",
          label: supporting,
          sourceId: sample.sourceId,
          quote: supporting,
          deadline: null,
          condition,
        },
        {
          kind: "action",
          label: "Invented obligation",
          sourceId: sample.sourceId,
          quote: "Pay the office a fee",
          deadline: null,
          condition: null,
        },
      ],
      uncertainties: uncertain ? [uncertain] : [],
    };
    const plan = parsePlan(
      JSON.stringify(output),
      sample.sourceId,
      sample.text,
    );
    expect(plan.summary).toBe(output.summary);
    expect(plan.items).toHaveLength(2);
    expect(plan.items[0]).toMatchObject({
      quote: action,
      deadline: uncertain ? null : deadline,
    });
    expect(plan.items[1]).toMatchObject({ quote: supporting, condition });
    expect(plan.uncertainties).toContain(
      "An instruction lacked matching source evidence and was omitted.",
    );
    if (uncertain) {
      expect(plan.uncertainties).toContain(uncertain);
      expect(plan.uncertainties).toContain(
        "A proposed deadline needs clarification.",
      );
    }
  },
);

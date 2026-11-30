import { expect, test } from "@playwright/test";

test("synthetic device fixture reaches evidence review and confirmation", async ({
  page,
}) => {
  const sentence = "Return the fictional renewal form by 15 March 2027.";
  await page.addInitScript(
    ({ quote }) => {
      Object.defineProperty(window, "LanguageModel", {
        configurable: true,
        value: {
          availability: async () => "available",
          create: async () => ({
            prompt: async (request: unknown) =>
              JSON.stringify(request).includes("RR_INVALID_DRAFT")
                ? "invalid output"
                : JSON.stringify({
                    title: "Test fixture renewal",
                    summary: "Read the renewal form.",
                    items: [
                      {
                        kind: "action",
                        label: "Return the renewal form",
                        sourceId: "private-notice",
                        quote,
                        condition: null,
                        deadline: "15 March 2027",
                      },
                    ],
                    uncertainties: [],
                  }),
          }),
        },
      });
    },
    { quote: sentence },
  );
  await page.goto("/private.html");
  await page.getByLabel("Notice text").fill(sentence);
  await page.getByRole("button", { name: "Analyze on this device" }).click();
  if (await page.getByText("AI setup is incomplete.", { exact: false }).count())
    test.skip();
  await expect(
    page.getByRole("heading", { name: "Test fixture renewal" }),
  ).toBeVisible();
  await expect(page.locator("blockquote")).toHaveText(sentence);
  await expect(page.getByText("Date to confirm: 15 March 2027")).toBeVisible();
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  await page.getByRole("button", { name: "Confirm and add task" }).click();
  await expect(
    page.getByRole("checkbox", { name: "Return the renewal form" }),
  ).toBeVisible();

  await page.getByLabel("Notice text").fill("RR_INVALID_DRAFT");
  await expect(page.getByText(/Firebase source:/)).toHaveCount(0);
  await page.getByRole("button", { name: "Analyze on this device" }).click();
  await expect(page.getByRole("status").first()).toContainText(
    "The model returned an unreadable plan.",
  );
  await expect(
    page.getByText(/Firebase source: on_device.*\d+ ms/),
  ).toBeVisible();
  await expect(page.locator("blockquote")).toHaveCount(0);
});

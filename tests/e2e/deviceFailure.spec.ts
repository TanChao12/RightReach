import { expect, test } from "@playwright/test";

test("device-only generation failure ends locally", async ({
  page,
  baseURL,
}) => {
  let cloudCalls = 0;
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith(":generateContent")) cloudCalls++;
    if (url.origin !== baseURL) await route.abort();
    else await route.continue();
  });
  await page.addInitScript(() => {
    // Force only the browser model to fail. Firebase routing remains real.
    Object.defineProperty(window, "LanguageModel", {
      configurable: true,
      value: {
        availability: async () => "available",
        create: async () => ({
          prompt: async () => {
            document.documentElement.dataset.testPromptFailed = "yes";
            throw new Error("Synthetic device failure");
          },
        }),
      },
    });
  });
  await page.goto("/");
  await page.getByText("Inference diagnostics", { exact: true }).click();
  const prepare = page.getByRole("button", { name: "Prepare on-device model" });
  test.skip(
    await prepare.isDisabled(),
    "Requires the public Firebase web settings.",
  );
  await prepare.click();
  await page.getByRole("button", { name: "Run on-device sample" }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-test-prompt-failed",
    "yes",
  );
  await expect(page.locator(".diagnostics").getByRole("status")).toContainText(
    "failed",
  );
  await expect(
    page.getByRole("region", { name: "Inference result" }),
  ).toHaveCount(0);
  expect(cloudCalls).toBe(0);
});

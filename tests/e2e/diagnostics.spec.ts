import { expect, test } from "@playwright/test";

test("inspects diagnostics without sending a sample", async ({ page }) => {
  const generationRequests: string[] = [];
  page.on("request", (req) => {
    if (req.url().includes(":generateContent"))
      generationRequests.push(req.method());
  });
  await page.goto("/");
  await page.getByText("Inference diagnostics", { exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Initialize local App Check" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Check browser readiness" }).click();
  await expect(page.locator(".diagnostics").getByRole("status")).toContainText(
    "Browser model availability:",
  );
  await expect(
    page.getByRole("button", { name: "Run on-device sample" }),
  ).toBeDisabled();
  for (const mode of ["Cloud only", "Prefer device with cloud fallback"]) {
    await page.getByRole("radio", { name: mode, exact: true }).check();
    const review = page.getByRole("button", { name: "Review cloud request" });
    if (
      await page
        .getByText("Firebase configuration is incomplete.", { exact: false })
        .count()
    ) {
      await expect(review).toBeDisabled();
    } else {
      await review.click();
      await expect(page.locator("pre")).toContainText(
        "fictional renewal notice",
      );
      await page.getByRole("button", { name: "Cancel" }).click();
      await expect(
        page.getByRole("button", { name: "Approve and run once" }),
      ).toHaveCount(0);
    }
  }
  expect(generationRequests).toEqual([]);
});

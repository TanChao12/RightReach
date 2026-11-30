import { expect, test } from "@playwright/test";

test("reads the bundled notice using only the keyboard", async ({
  page,
  baseURL,
}) => {
  const externalOrigins = new Set<string>();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.name));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push("console error");
  });
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.protocol.startsWith("http") && url.origin !== baseURL)
      externalOrigins.add(url.origin);
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Your notice, step by step.",
  );
  await expect(
    page.getByText("Fictional notices", { exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to notice" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Scan or paste a private notice" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(
    page.getByText("Original notice text", { exact: true }),
  ).toBeFocused();
  const text = page.getByText("To renew your community support,", {
    exact: false,
  });
  await expect(text).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(text).toBeHidden();
  await page.keyboard.press("Space");
  await expect(text).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  expect([...externalOrigins]).toEqual([]);
  expect(errors).toEqual([]);
});

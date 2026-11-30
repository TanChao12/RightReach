import { expect, test } from "@playwright/test";

test.use({ launchOptions: { args: ["--use-fake-device-for-media-stream"] } });

test("scans a fictional notice locally and adds editable text only on confirmation", async ({
  page,
  context,
}) => {
  const requests: { url: string; method: string; body: string | null }[] = [];
  context.on("request", (request) =>
    requests.push({
      url: request.url(),
      method: request.method(),
      body: request.postData(),
    }),
  );
  await page.goto("/private.html");
  const origin = new URL(page.url()).origin;
  const marker = "SYNTHETICNOTICE";
  const photo = await page.evaluate((marker) => {
    const image = document.createElement("canvas");
    image.width = 1080;
    image.height = 400;
    const context = image.getContext("2d")!;
    context.fillStyle = "white";
    context.fillRect(0, 0, image.width, image.height);
    context.fillStyle = "black";
    context.font = "42px Arial";
    context.fillText(marker, 40, 100);
    context.fillText("Return the renewal form by 15 March 2027.", 40, 200);
    return image.toDataURL("image/png").split(",")[1]!;
  }, marker);
  const input = page.getByRole("textbox", { name: "Notice text" });
  await input.fill("Existing fictional draft.");
  await page.locator('input[type="file"]').setInputFiles({
    name: "fictional-notice.png",
    mimeType: "image/png",
    buffer: Buffer.from(photo, "base64"),
  });
  const useText = page.getByRole("button", {
    name: "Replace notice with scan",
  });
  await expect(useText).toBeVisible({ timeout: 20_000 });
  await expect(input).toHaveValue("Existing fictional draft.");
  await useText.click();
  await expect(input).toHaveValue(/SYNTHETICNOTICE[\s\S]+15 March 2027/);
  await expect(input).toBeFocused();
  await page.reload();
  await expect(input).toHaveValue("");
  expect(requests).toContainEqual(
    expect.objectContaining({ url: origin + "/ocr/v7/worker.min.js" }),
  );
  expect(
    requests.filter(
      ({ url, method, body }) =>
        new URL(url).origin !== origin ||
        method !== "GET" ||
        body !== null ||
        url.includes(marker),
    ),
  ).toEqual([]);
});

test("opens the browser camera and releases its track when closed", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["camera"]);
  await page.goto("/private.html");
  await page.getByRole("button", { name: "Open camera" }).click();
  await expect(page.getByRole("button", { name: "Take photo" })).toBeEnabled();
  const preview = page.getByLabel("Letter camera preview");
  const track = await preview.evaluateHandle(
    (element: HTMLVideoElement) =>
      (element.srcObject as MediaStream).getVideoTracks()[0]!,
  );
  expect(await track.evaluate((item) => item.readyState)).toBe("live");
  await page.getByRole("button", { name: "Close camera" }).click();
  await expect(preview).toBeHidden();
  expect(await track.evaluate((item) => item.readyState)).toBe("ended");
  await track.dispose();
});

test("uses a camera frame to scan the notice and closes the stream", async ({
  page,
}) => {
  await page.goto("/private.html");
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const image = document.createElement("canvas");
      image.width = 1000;
      image.height = 360;
      const context = image.getContext("2d")!;
      const stream = image.captureStream(12);
      const track = stream.getVideoTracks()[0]!;
      const timer = window.setInterval(() => {
        if (track.readyState === "ended") window.clearInterval(timer);
        context.fillStyle = "white";
        context.fillRect(0, 0, image.width, image.height);
        context.fillStyle = "black";
        context.font = "44px Arial";
        context.fillText("Return the form by 15 March 2027.", 40, 175);
      }, 82);
      return stream;
    };
  });
  await page.getByRole("button", { name: "Open camera" }).click();
  const capture = page.getByRole("button", { name: "Take photo" });
  await expect(capture).toBeEnabled();
  const preview = page.getByLabel("Letter camera preview");
  const track = await preview.evaluateHandle(
    (element: HTMLVideoElement) =>
      (element.srcObject as MediaStream).getVideoTracks()[0]!,
  );
  await capture.click();
  await expect(preview).toBeHidden();
  expect(await track.evaluate((item) => item.readyState)).toBe("ended");
  await track.dispose();
  const useText = page.getByRole("button", { name: "Use scanned text" });
  await expect(useText).toBeVisible({ timeout: 20_000 });
  await useText.click();
  await expect(page.getByRole("textbox", { name: "Notice text" })).toHaveValue(
    /15 March 2027/,
  );
});

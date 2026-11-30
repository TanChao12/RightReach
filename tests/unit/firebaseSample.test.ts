import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { approveSample, reviewSample } from "../../src/privacy/sampleApproval";
import { explainFailure } from "../../src/ai/errors";

const { token } = vi.hoisted(() => ({ token: vi.fn() }));
vi.mock("firebase/app-check", () => ({
  initializeAppCheck: () => ({}),
  ReCaptchaEnterpriseProvider: class {},
  getToken: token,
}));

describe("pinned Firebase SDK with intercepted transport", () => {
  let adapter: typeof import("../../src/ai/firebaseSample");
  const fetchStub = vi.fn<typeof fetch>();
  beforeAll(async () => {
    for (const name of [
      "FIREBASE_API_KEY",
      "FIREBASE_PROJECT_ID",
      "FIREBASE_APP_ID",
      "RECAPTCHA_ENTERPRISE_SITE_KEY",
      "CLOUD_MODEL",
    ])
      vi.stubEnv("VITE_" + name, "unit-only");
    vi.stubGlobal("fetch", fetchStub);
    vi.stubGlobal("window", {});
    adapter = await import("../../src/ai/firebaseSample");
  });
  beforeEach(() => {
    fetchStub.mockReset();
    token.mockReset();
  });
  afterAll(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("blocks device-only setup without the Chrome API before transport", async () => {
    await expect(adapter.prepareDevice(vi.fn())).rejects.toThrow(
      "on-device model",
    );
    await expect(adapter.runDevice()).rejects.toThrow("Prepare");
    expect(fetchStub).not.toHaveBeenCalled();
  });

  it("blocks the preferred path when App Check rejects attestation", async () => {
    token.mockRejectedValue(new Error("test attestation failure"));
    const review = reviewSample("prefer", "unit-only");
    await expect(adapter.runPreferred(approveSample(review))).rejects.toThrow(
      "App Check",
    );
    expect(fetchStub).not.toHaveBeenCalled();
  });

  it.each([
    "diagnostic",
    "synthetic.community-support.renewal.v1",
    "field-enrolment",
  ])(
    "sends the exact reviewed bytes for %s and reports quota failure",
    async (source) => {
      token.mockResolvedValue({ token: "unit-only" });
      fetchStub.mockResolvedValue(
        new Response(
          JSON.stringify({ error: { message: "Unit test quota" } }),
          {
            status: 429,
          },
        ),
      );
      const review = reviewSample("cloud", "unit-only", source);
      await expect(
        adapter.runCloud(approveSample(review)).catch((error) => {
          throw new Error(explainFailure(error));
        }),
      ).rejects.toThrow("Quota");
      expect(fetchStub).toHaveBeenCalledTimes(1);
      expect(fetchStub.mock.calls[0]?.[1]?.body).toBe(review.body);
    },
  );
});

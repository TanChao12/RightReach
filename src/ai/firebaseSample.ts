import { initializeApp, setLogLevel } from "firebase/app";
import {
  getToken,
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
} from "firebase/app-check";
import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
  type GenerativeModel,
} from "firebase/ai";
import {
  consumeApproval,
  samplePrompt,
  type ApprovedSample,
} from "../privacy/sampleApproval";
import { diagnosticConfig } from "./config";
import { actionPrompt, localResponseSchema } from "../domain/extraction";
import { browserModel, deviceAvailability, textModelOptions } from "./device";
import { AppCheckError, DiagnosticError } from "./errors";

export function localDebugEnabled() {
  return (
    import.meta.env.RIGHTREACH_DEBUG_SERVER === true &&
    window.location.origin === "http://localhost:5173"
  );
}

function requireConfig() {
  if (!diagnosticConfig)
    throw new DiagnosticError(
      "Firebase configuration is incomplete. Fill the five public settings in .env.local and restart Vite.",
    );
  return diagnosticConfig;
}

function initializeServices() {
  const { apiKey, projectId, appId, siteKey } = requireConfig();
  setLogLevel("silent");
  const app = initializeApp({ apiKey, projectId, appId });
  const globals = globalThis as typeof globalThis & {
    FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string;
  };
  if (import.meta.env.RIGHTREACH_DEBUG_SERVER && localDebugEnabled()) {
    // The SDK creates and retains the value in this browser. Never read it.
    globals.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  } else if (globals.FIREBASE_APPCHECK_DEBUG_TOKEN) {
    throw new DiagnosticError(
      "Unexpected App Check debug setting. Reload in a clean browser context.",
    );
  }
  const check = initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(siteKey),
    isTokenAutoRefreshEnabled: !localDebugEnabled(),
  });
  const ai = getAI(app, { backend: new GoogleAIBackend() });
  return { ai, check };
}

let services: ReturnType<typeof initializeServices> | undefined;
function firebase() {
  return (services ??= initializeServices());
}

export function initializeLocalRegistration() {
  if (!localDebugEnabled())
    throw new DiagnosticError(
      "Open the localhost development server to register this browser.",
    );
  firebase();
}

export async function checkAttestation(forceRefresh = false) {
  const { check } = firebase();
  try {
    await getToken(check, forceRefresh);
  } catch (error) {
    const code = (error as { code?: unknown } | null)?.code;
    if (code === "appCheck/fetch-network-error")
      throw new AppCheckError(
        "App Check could not reach Firebase. Restore connectivity and check browser request blocking.",
      );
    if (code === "appCheck/throttled" || code === "appCheck/initial-throttle")
      throw new AppCheckError(
        "App Check is throttled. Confirm browser registration and wait for the cooldown before retrying.",
      );
    throw new AppCheckError(
      localDebugEnabled()
        ? "App Check exchange failed. Register this browser’s debug token for the configured web app, check connectivity, then retry after any Firebase cooldown."
        : "App Check attestation failed. Verify the registered site key, origin and connectivity.",
    );
  }
}

function modelFor(mode: InferenceMode, structured = false) {
  setLogLevel("silent");
  // Without LanguageModel the 13.4.0 browser SDK creates no Chrome adapter.
  // Its dispatch then takes the cloud branch even for ONLY_ON_DEVICE.
  if (mode === InferenceMode.ONLY_ON_DEVICE && !browserModel())
    throw new DiagnosticError(
      "The browser does not expose a usable on-device model.",
    );
  // Device-only work must never initialize a third-party attestation script
  // on a page containing private text. The cloud adapter retains App Check.
  const settings = requireConfig();
  const ai =
    mode === InferenceMode.ONLY_ON_DEVICE
      ? getAI(
          initializeApp(
            {
              apiKey: settings.apiKey,
              projectId: settings.projectId,
              appId: settings.appId,
            },
            { name: "rightreach-local", automaticDataCollectionEnabled: false },
          ),
          { backend: new GoogleAIBackend() },
        )
      : firebase().ai;
  return getGenerativeModel(ai, {
    mode,
    inCloudParams: {
      model: settings.cloudModel,
      ...(structured && {
        generationConfig: { responseMimeType: "application/json" },
      }),
    },
    onDeviceParams: {
      createOptions: textModelOptions(),
      ...(structured && {
        promptOptions: { responseConstraint: localResponseSchema },
      }),
    },
  });
}

let prepared: GenerativeModel | undefined;
export async function prepareDevice(
  progress: (fraction: number) => void,
  structured = false,
) {
  prepared = undefined;
  const model = modelFor(InferenceMode.ONLY_ON_DEVICE, structured);
  try {
    await model.initializeDeviceModel(progress);
  } catch {
    throw new DiagnosticError(
      "Chrome could not prepare the English model. Check browser readiness, free disk space, the download connection and Broker State in chrome://on-device-internals.",
    );
  }
  if ((await deviceAvailability()) !== "available")
    throw new DiagnosticError(
      "The English text model is not ready. Check Chrome’s on-device model status.",
    );
  prepared = model;
}

async function measure(model: GenerativeModel, prompt: string) {
  const start = performance.now();
  const { response } = await model.generateContent(prompt);
  const latencyMs = Math.round(performance.now() - start);
  const text = response.text();
  if (!text.trim()) throw new DiagnosticError("The model returned no text.");
  return { source: response.inferenceSource ?? "unknown", latencyMs, text };
}

async function devicePrompt(prompt: string) {
  if (
    !prepared ||
    !browserModel() ||
    (await deviceAvailability()) !== "available"
  )
    throw new DiagnosticError(
      "Prepare the on-device model before running the sample.",
    );
  try {
    return await measure(prepared, prompt);
  } catch (error) {
    if (error instanceof DiagnosticError) throw error;
    throw new DiagnosticError(
      "On-device generation failed. Recheck browser readiness and prepare the English model again. The run stopped on this device.",
    );
  }
}
export const runDevice = () => devicePrompt(samplePrompt);
export const extractOnDevice = (id: string, text: string) =>
  devicePrompt(actionPrompt(id, text));

async function runApproved(review: ApprovedSample, mode: "cloud" | "prefer") {
  const prompt = consumeApproval(review, mode, requireConfig().cloudModel);
  const model = modelFor(
    mode === "cloud"
      ? InferenceMode.ONLY_IN_CLOUD
      : InferenceMode.PREFER_ON_DEVICE,
    review.source !== "diagnostic",
  );
  if (mode === "prefer") {
    // Start preparation from the approval gesture. The SDK checks readiness
    // at generation time and can use the approved cloud route during download.
    void model.initializeDeviceModel().catch(() => undefined);
  }
  await checkAttestation();
  return measure(model, prompt);
}
export const runCloud = (review: ApprovedSample) =>
  runApproved(review, "cloud");
export const runPreferred = (review: ApprovedSample) =>
  runApproved(review, "prefer");

import { useRef, useState } from "react";
import { diagnosticConfig } from "../../ai/config";
import { browserModel, deviceAvailability } from "../../ai/device";
import { AppCheckError, explainFailure } from "../../ai/errors";
import {
  checkAttestation,
  localDebugEnabled,
  initializeLocalRegistration,
  prepareDevice,
  runCloud,
  runDevice,
  runPreferred,
} from "../../ai/firebaseSample";
import {
  approveSample,
  cancelReview,
  reviewSample,
  type CloudMode,
} from "../../privacy/sampleApproval";

type Mode = "device" | CloudMode;
type Result = Awaited<ReturnType<typeof runDevice>>;

export function Diagnostics() {
  const [mode, setMode] = useState<Mode>("device");
  const [review, setReview] = useState<ReturnType<typeof reviewSample> | null>(
    null,
  );
  const [ready, setReady] = useState(false);
  const [availability, setAvailability] = useState("Unchecked");
  const [attestation, setAttestation] = useState("Unchecked");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [status, setStatus] = useState("No inference run.");
  const [result, setResult] = useState<Result | null>(null);

  function choose(next: Mode) {
    if (review) cancelReview(review);
    setMode(next);
    setResult(null);
    setStatus("No inference run.");
    setReview(null);
  }

  async function perform(work: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setResult(null);
    try {
      await work();
    } catch (error) {
      if (error instanceof AppCheckError)
        setAttestation("Token exchange failed");
      setStatus(explainFailure(error));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function run() {
    void perform(async () => {
      setStatus("Running the synthetic sample…");
      let response: Result;
      if (mode === "device") response = await runDevice();
      else {
        if (!review || review.mode !== mode)
          throw new Error("Missing approval.");
        setReview(null);
        const approved = approveSample(review);
        response = await (mode === "cloud"
          ? runCloud(approved)
          : runPreferred(approved));
        setAttestation("Token obtained");
      }
      setResult(response);
      setStatus("Inference completed.");
    });
  }

  return (
    <details className="diagnostics">
      <summary>Inference diagnostics</summary>
      <p>Test Firebase with the bundled fictional notice.</p>
      <dl>
        <dt>Browser Prompt API</dt>
        <dd>{browserModel() ? "Present" : "Absent"}</dd>
        <dt>English text model</dt>
        <dd>{availability}</dd>
        <dt>Firebase configuration</dt>
        <dd>{diagnosticConfig ? "Loaded" : "Incomplete"}</dd>
        <dt>App Check</dt>
        <dd>
          {attestation} ·{" "}
          {localDebugEnabled()
            ? "Local debug provider"
            : "reCAPTCHA Enterprise"}
        </dd>
      </dl>
      {import.meta.env.RIGHTREACH_DEBUG_SERVER && localDebugEnabled() && (
        <button
          disabled={busy || !diagnosticConfig}
          onClick={() =>
            void perform(async () => {
              initializeLocalRegistration();
              setStatus(
                "Register the SDK-generated token privately in Firebase Console. Find it in this browser’s DevTools Console, then check App Check.",
              );
            })
          }
        >
          Initialize local App Check
        </button>
      )}
      <button
        disabled={busy || !diagnosticConfig}
        onClick={() =>
          void perform(async () => {
            setAttestation("Checking");
            setStatus("Checking App Check…");
            try {
              await checkAttestation(true);
            } catch (error) {
              setAttestation("Check failed");
              throw error;
            }
            setAttestation("Token obtained");
            setStatus("Firebase returned an App Check token.");
          })
        }
      >
        Check App Check
      </button>
      <p>
        Configured cloud model:{" "}
        <strong>{diagnosticConfig?.cloudModel ?? "Unconfigured"}</strong>
      </p>
      {!diagnosticConfig && (
        <p>
          Firebase configuration is incomplete. Fill the five public settings in
          .env.local and restart Vite.
        </p>
      )}
      <fieldset disabled={busy}>
        <legend>Inference mode</legend>
        {(
          [
            ["device", "On-device only"],
            ["cloud", "Cloud only"],
            ["prefer", "Prefer device with cloud fallback"],
          ] as const
        ).map(([value, label]) => (
          <label key={value}>
            <input
              type="radio"
              name="diagnostic-mode"
              checked={mode === value}
              onChange={() => choose(value)}
            />{" "}
            {label}
          </label>
        ))}
      </fieldset>
      <div className="diagnostic-controls">
        <button
          disabled={busy}
          onClick={() =>
            void perform(async () => {
              setStatus("Checking the browser…");
              const availability = await deviceAvailability();
              setAvailability(availability);
              if (availability !== "available") setReady(false);
              setStatus("Browser model availability: " + availability);
            })
          }
        >
          Check browser readiness
        </button>
        {mode === "device" && (
          <>
            <button
              disabled={busy || !diagnosticConfig}
              onClick={() =>
                void perform(async () => {
                  setReady(false);
                  setStatus("Preparing the English text model…");
                  await prepareDevice((value) =>
                    setStatus(
                      "Model download: " + Math.round(value * 100) + "%",
                    ),
                  );
                  setReady(true);
                  setAvailability("available");
                  setStatus("On-device model ready.");
                })
              }
            >
              Prepare on-device model
            </button>
            <button disabled={busy || !ready} onClick={run}>
              Run on-device sample
            </button>
          </>
        )}
        {mode !== "device" && !review && (
          <button
            disabled={busy || !diagnosticConfig}
            onClick={() => {
              if (diagnosticConfig) {
                setReview(reviewSample(mode, diagnosticConfig.cloudModel));
                setResult(null);
                setStatus("Review the request before sending.");
              }
            }}
          >
            Review cloud request
          </button>
        )}
      </div>
      {review && (
        <section aria-label="Cloud request review">
          <p>
            {mode === "prefer"
              ? "Firebase may send this request to the cloud if on-device inference is unavailable."
              : "Firebase will send this request to the cloud."}{" "}
            Destination model: {review.cloudModel}.
          </p>
          <pre>{review.body}</pre>
          <button disabled={busy} onClick={run}>
            Approve and run once
          </button>{" "}
          <button
            onClick={() => {
              cancelReview(review);
              setReview(null);
              setStatus("Request cancelled.");
            }}
          >
            Cancel
          </button>
        </section>
      )}
      <p role="status">{status}</p>
      {result && (
        <section aria-label="Inference result">
          <dl>
            <dt>SDK inference source</dt>
            <dd>{result.source}</dd>
            <dt>Generation latency</dt>
            <dd>{result.latencyMs} ms</dd>
          </dl>
          <h3>Model response</h3>
          <p className="notice-text">{result.text}</p>
        </section>
      )}
    </details>
  );
}

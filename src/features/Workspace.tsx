import { useRef, useState } from "react";
import { samples, fieldChoices, publicText } from "../domain/catalog";
import {
  maxNoticeLength,
  parsePlan,
  type ActionPlan,
} from "../domain/extraction";
import { diagnosticConfig } from "../ai/config";
import {
  prepareDevice,
  extractOnDevice,
  runCloud,
  runPreferred,
} from "../ai/firebaseSample";
import { DiagnosticError, explainFailure } from "../ai/errors";
import {
  reviewSample,
  approveSample,
  cancelReview,
  type SampleReview,
  type CloudMode,
} from "../privacy/sampleApproval";
import { Tasks } from "./tasks/Tasks";
import { NoticeScanner } from "./scan/NoticeScanner";

export function Workspace({ privatePage }: { privatePage: boolean }) {
  const noticeInput = useRef<HTMLTextAreaElement>(null);
  const [id, setId] = useState(samples[0]!.sourceId),
    [input, setInput] = useState(""),
    [mode, setMode] = useState<CloudMode>("prefer");
  const [review, setReview] = useState<SampleReview | null>(null),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState("");
  const [plan, setPlan] = useState<ActionPlan | null>(null);
  const [observation, setObservation] = useState<{
    source: string;
    latencyMs: number;
  } | null>(null);
  const sourceId = privatePage ? "private-notice" : id;
  const original = privatePage ? input : publicText(id);
  function reset() {
    if (review) cancelReview(review);
    setReview(null);
    setPlan(null);
    setObservation(null);
    setStatus("");
  }
  async function analyze() {
    if (busy) return;
    setBusy(true);
    setPlan(null);
    setObservation(null);
    try {
      if (!diagnosticConfig)
        throw new DiagnosticError(
          "AI setup is incomplete. You can add tasks below.",
        );
      let response;
      if (privatePage) {
        if (!original.trim() || original.length > maxNoticeLength)
          throw new DiagnosticError(
            "Enter a notice of up to 12,000 characters.",
          );
        setStatus("Preparing the model on this device…");
        await prepareDevice(
          (value) =>
            setStatus("Downloading model: " + Math.round(value * 100) + "%"),
          true,
        );
        setStatus("Reading your notice on this device…");
        response = await extractOnDevice(sourceId, original);
      } else {
        if (!review) {
          setReview(reviewSample(mode, diagnosticConfig.cloudModel, id));
          setStatus("Check the wording and destination before approving.");
          return;
        }
        setReview(null);
        setStatus("Reading the approved sample…");
        const grant = approveSample(review);
        response = await (mode === "cloud"
          ? runCloud(grant)
          : runPreferred(grant));
      }
      setObservation({
        source: response.source,
        latencyMs: response.latencyMs,
      });
      try {
        setPlan(parsePlan(response.text, sourceId, original));
      } catch {
        throw new DiagnosticError(
          "The model returned an unreadable plan. Review the original and add tasks manually.",
        );
      }
      setStatus("Draft ready. Compare every instruction with its source.");
    } catch (error) {
      setStatus(explainFailure(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <section className="sheet workspace" aria-labelledby="workspace-title">
        <p className="source-label">
          {privatePage ? "On this device" : "Fictional notices"}
        </p>
        <h2 id="workspace-title">
          {privatePage ? "Read a private notice" : "Understand a notice"}
        </h2>
        <p>
          {privatePage
            ? "Your notice stays in this tab. If local AI is unavailable, you can still build a checklist."
            : "Explore an example or open a separate workspace for your own notice."}
        </p>
        <a href={privatePage ? "/" : "/private.html"}>
          {privatePage
            ? "Return to fictional samples"
            : "Scan or paste a private notice →"}
        </a>
        <fieldset disabled={busy}>
          <legend>{privatePage ? "Your document" : "Choose a source"}</legend>
          {privatePage ? (
            <>
              <NoticeScanner
                hasNotice={!!input.trim()}
                onText={(text) => {
                  reset();
                  setInput(text);
                  noticeInput.current?.focus();
                }}
              />
              <label>
                Notice text
                <textarea
                  ref={noticeInput}
                  spellCheck={false}
                  autoComplete="off"
                  maxLength={maxNoticeLength}
                  value={input}
                  onChange={(e) => {
                    reset();
                    setInput(e.target.value);
                  }}
                />
              </label>
              <button
                type="button"
                disabled={!input}
                onClick={() => {
                  reset();
                  setInput("");
                }}
              >
                Clear notice
              </button>
            </>
          ) : (
            <>
              <select
                aria-label="Notice or selected requirement"
                value={id}
                onChange={(e) => {
                  reset();
                  setId(e.target.value);
                }}
              >
                {samples.map((s) => (
                  <option key={s.sourceId} value={s.sourceId}>
                    {s.title}
                  </option>
                ))}
                <optgroup label="Share a selected requirement only">
                  {Object.entries(fieldChoices).map(([key, v]) => (
                    <option key={key} value={key}>
                      {v}
                    </option>
                  ))}
                </optgroup>
              </select>
              <details open>
                <summary>Original notice text</summary>
                <p className="notice-text">{original}</p>
              </details>
              <label>
                Processing mode
                <select
                  value={mode}
                  onChange={(e) => {
                    reset();
                    setMode(e.target.value as CloudMode);
                  }}
                >
                  <option value="prefer">
                    Prefer device · allow approved cloud fallback
                  </option>
                  <option value="cloud">Cloud only · approval required</option>
                </select>
              </label>
            </>
          )}
          {review && (
            <>
              <h3>Review the exact request</h3>
              <p>
                Destination: {review.cloudModel}. This request can be processed
                in the cloud.
              </p>
              <pre>{review.body}</pre>
            </>
          )}
          <button
            className="primary"
            disabled={busy || (privatePage && !input.trim())}
            onClick={() => void analyze()}
          >
            {privatePage
              ? "Analyze on this device"
              : review
                ? "Approve and analyze once"
                : "Review AI request"}
          </button>
          {review && <button onClick={reset}>Cancel request</button>}
        </fieldset>
        <p role="status">{status}</p>
        {observation && (
          <p>
            Firebase source: {observation.source} · {observation.latencyMs} ms
          </p>
        )}
      </section>
      {plan && (
        <section className="sheet">
          <p className="source-label">Draft for review</p>
          <h2>{plan.title}</h2>
          <p>{plan.summary}</p>
          {plan.uncertainties.map((u, i) => (
            <p key={i}>Needs review: {u}</p>
          ))}
        </section>
      )}
      <Tasks items={plan?.items ?? []} />
    </>
  );
}

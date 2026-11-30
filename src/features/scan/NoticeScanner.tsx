import { useEffect, useRef, useState } from "react";
import { DiagnosticError } from "../../ai/errors";
import { photoDimensions, readNoticePhoto } from "./readNoticePhoto";

export function NoticeScanner({
  hasNotice,
  onText,
}: {
  hasNotice: boolean;
  onText: (text: string) => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const scan = useRef<AbortController | null>(null);
  const mounted = useRef(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [draft, setDraft] = useState("");

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      scan.current?.abort();
      stream.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  function closeCamera() {
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
    setCameraOpen(false);
    setCameraReady(false);
  }

  async function openCamera() {
    setBusy(true);
    setStatus("Opening the camera…");
    try {
      const capture = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1920 },
          height: { ideal: 1920 },
        },
        audio: false,
      });
      const view = video.current;
      if (!view || !mounted.current) {
        capture.getTracks().forEach((track) => track.stop());
        return;
      }
      stream.current = capture;
      view.srcObject = capture;
      setCameraOpen(true);
      setStatus("Fit the whole page in the frame and keep it steady.");
      await view.play();
    } catch {
      if (!mounted.current) return;
      closeCamera();
      setStatus(
        "The camera could not open. Check camera permission or choose a photo instead.",
      );
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  async function readPhoto(photo: Blob) {
    const controller = new AbortController();
    scan.current = controller;
    setBusy(true);
    setDraft("");
    setStatus(
      "Preparing the English scanner. The first scan may need a connection to load its files.",
    );
    try {
      const text = await readNoticePhoto(photo, controller.signal, () => {
        if (!controller.signal.aborted)
          setStatus("Reading the photo on this device…");
      });
      if (controller.signal.aborted) return;
      setDraft(text);
      setStatus(
        "Text is ready. Check dates, names and requirements against the original.",
      );
    } catch (error) {
      if (controller.signal.aborted) return;
      setStatus(
        error instanceof DiagnosticError
          ? error.message
          : "This photo could not be scanned. Try a clearer photo or paste the text.",
      );
    } finally {
      if (scan.current === controller) scan.current = null;
      if (mounted.current) setBusy(false);
    }
  }

  async function takePhoto() {
    const view = video.current;
    if (!view || !view.videoWidth || !view.videoHeight) return;
    setBusy(true);
    const canvas = document.createElement("canvas");
    const size = photoDimensions(view.videoWidth, view.videoHeight);
    canvas.width = size.width;
    canvas.height = size.height;
    let photo: Blob | null = null;
    try {
      const context = canvas.getContext("2d", { alpha: false });
      if (context) {
        context.drawImage(view, 0, 0, size.width, size.height);
        closeCamera();
        photo = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/jpeg", 0.92),
        );
      }
    } catch {
      closeCamera();
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
    if (!mounted.current) return;
    if (photo) await readPhoto(photo);
    else {
      setBusy(false);
      setStatus(
        "The photo could not be captured. Try again or choose an image.",
      );
    }
  }

  return (
    <div className="notice-scanner" role="group" aria-labelledby="scan-title">
      <h3 id="scan-title">Scan a letter</h3>
      <p>
        Take a clear photo of one page or choose a JPG or PNG. The photo is read
        on this device.
      </p>
      <input
        ref={fileInput}
        type="file"
        accept="image/jpeg,image/png"
        aria-label="Notice photo"
        hidden
        onChange={(event) => {
          const photo = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (photo) void readPhoto(photo);
        }}
      />
      <video
        ref={video}
        className="scanner-preview"
        aria-label="Letter camera preview"
        hidden={!cameraOpen}
        autoPlay
        muted
        playsInline
        onPlaying={() => setCameraReady(true)}
      />
      <div className="scanner-controls">
        {cameraOpen ? (
          <>
            <button
              type="button"
              disabled={!cameraReady || busy}
              onClick={() => void takePhoto()}
            >
              Take photo
            </button>
            <button
              type="button"
              onClick={() => {
                closeCamera();
                setStatus("");
              }}
            >
              Close camera
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={busy || !!draft}
              onClick={() => void openCamera()}
            >
              Open camera
            </button>
            <button
              type="button"
              disabled={busy || !!draft}
              onClick={() => fileInput.current?.click()}
            >
              Choose photo
            </button>
          </>
        )}
        {draft && (
          <>
            <button
              type="button"
              onClick={() => {
                onText(draft);
                setDraft("");
                setStatus("Scanned text added. Review it before continuing.");
              }}
            >
              {hasNotice ? "Replace notice with scan" : "Use scanned text"}
            </button>
            <button
              type="button"
              onClick={() => {
                setDraft("");
                setStatus("");
              }}
            >
              Discard scan
            </button>
          </>
        )}
      </div>
      <p aria-live="polite" className="scanner-status">
        {status}
      </p>
    </div>
  );
}

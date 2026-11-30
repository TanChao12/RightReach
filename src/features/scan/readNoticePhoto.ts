import { maxNoticeLength } from "../../domain/extraction";
import { DiagnosticError } from "../../ai/errors";

const maxFileSize = 20 * 1024 * 1024;
export const maxPhotoEdge = 2400;

async function decodePhoto(photo: Blob) {
  if (photo.size === 0 || photo.size > maxFileSize)
    throw new DiagnosticError("Choose a JPG or PNG image smaller than 20 MB.");
  const bytes = new Uint8Array(await photo.slice(0, 8).arrayBuffer());
  const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every(
    (byte, index) => bytes[index] === byte,
  );
  if (!jpeg && !png) throw new DiagnosticError("Choose a JPG or PNG photo.");
  try {
    return await createImageBitmap(photo, { imageOrientation: "from-image" });
  } catch {
    throw new DiagnosticError(
      "That photo could not be opened. Try a new JPG or PNG image.",
    );
  }
}

export function photoDimensions(width: number, height: number) {
  const scale = Math.min(1, maxPhotoEdge / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export async function readNoticePhoto(
  photo: Blob,
  signal: AbortSignal,
  onRead: () => void,
) {
  const bitmap = await decodePhoto(photo);
  const canvas = document.createElement("canvas");
  const size = photoDimensions(bitmap.width, bitmap.height);
  canvas.width = size.width;
  canvas.height = size.height;
  try {
    const context = canvas.getContext("2d", { alpha: false });
    if (!context)
      throw new DiagnosticError(
        "This browser could not open the photo scanner.",
      );
    context.fillStyle = "white";
    context.fillRect(0, 0, size.width, size.height);
    context.drawImage(bitmap, 0, 0, size.width, size.height);
  } finally {
    bitmap.close();
  }

  try {
    const { createWorker, OEM } = await import("tesseract.js");
    const assets = new URL("/ocr/v7/", location.origin);
    signal.throwIfAborted();
    let stop!: (reason: Error) => void;
    const stopped = new Promise<never>((_, reject) => {
      stop = reject;
    });
    const abort = () =>
      stop(new DiagnosticError("The photo scan was cancelled."));
    signal.addEventListener("abort", abort, { once: true });
    const timeout = window.setTimeout(
      () =>
        stop(
          new DiagnosticError(
            "Scanning timed out. Reconnect if this is your first scan, or try a smaller, clearer photo.",
          ),
        ),
      60_000,
    );
    const workerReady = createWorker("eng", OEM.LSTM_ONLY, {
      workerPath: new URL("worker.min.js", assets).href,
      corePath: new URL("tesseract-core-lstm.js", assets).href,
      langPath: assets.href,
      workerBlobURL: false,
      cacheMethod: "none",
      errorHandler: () =>
        stop(
          new DiagnosticError(
            "The scanner could not read the photo. Check your connection for the first scan, or try a clearer image.",
          ),
        ),
    });
    try {
      const worker = await Promise.race([workerReady, stopped]);
      onRead();
      const { data } = await Promise.race([worker.recognize(canvas), stopped]);
      const text = data.text.trim();
      if (!text)
        throw new DiagnosticError(
          "No text was found. Retake the photo with the whole page in good light.",
        );
      if (text.length > maxNoticeLength)
        throw new DiagnosticError(
          "This photo contains more text than one notice can hold. Try a photo of a smaller section.",
        );
      return text;
    } finally {
      window.clearTimeout(timeout);
      signal.removeEventListener("abort", abort);
      void workerReady
        .then((worker) => worker.terminate())
        .catch(() => undefined);
    }
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

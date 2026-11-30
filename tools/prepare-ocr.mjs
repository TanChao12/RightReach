import { copyFile, mkdir } from "node:fs/promises";

const destination = "public/ocr/v7";
await mkdir(destination, { recursive: true });
const assets = {
  "worker.min.js": "tesseract.js/dist/worker.min.js",
  "tesseract-core-lstm.js": "tesseract.js-core/tesseract-core-lstm.js",
  "tesseract-core-lstm.wasm": "tesseract.js-core/tesseract-core-lstm.wasm",
  "eng.traineddata.gz":
    "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
  "tesseract-license.md": "tesseract.js/LICENSE.md",
  "worker.min.js.LICENSE.txt": "tesseract.js/dist/worker.min.js.LICENSE.txt",
  "core-license.txt": "tesseract.js-core/LICENSE",
};
await Promise.all(
  Object.entries(assets).map(([name, source]) =>
    copyFile(`node_modules/${source}`, `${destination}/${name}`),
  ),
);

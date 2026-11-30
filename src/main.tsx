import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { SampleNoticePage } from "./features/sample-notice/SampleNoticePage";
import "./ui/styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("Application root is missing.");
createRoot(root).render(
  <StrictMode>
    <SampleNoticePage />
  </StrictMode>,
);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  void navigator.serviceWorker.register("/sw.js").catch(() => {
    // The online workflow also works when browser policy disables caching.
  });
}

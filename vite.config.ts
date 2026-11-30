import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import hostingConfig from "./firebase.json" with { type: "json" };

const scannerContentPolicy = hostingConfig.hosting.headers.find(
  ({ source }) => source === "/ocr/**",
)!.headers[0]!.value;

export default defineConfig(({ command, mode, isPreview }) => ({
  plugins: [
    react(),
    {
      name: "scanner-worker-policy",
      configureServer(server) {
        server.middlewares.use("/ocr", (_, response, next) => {
          response.setHeader("Content-Security-Policy", scannerContentPolicy);
          next();
        });
      },
      configurePreviewServer(server) {
        server.middlewares.use("/ocr", (_, response, next) => {
          response.setHeader("Content-Security-Policy", scannerContentPolicy);
          next();
        });
      },
    },
    {
      name: "private-dev-preamble",
      apply: "serve",
      transformIndexHtml(html, ctx) {
        return ctx.path === "/private.html"
          ? html.replace(
              "script-src 'self';",
              "script-src 'self' 'unsafe-inline';",
            )
          : html;
      },
    },
  ],
  build: { rolldownOptions: { input: ["index.html", "private.html"] } },
  define: {
    "import.meta.env.RIGHTREACH_DEBUG_SERVER": JSON.stringify(
      command === "serve" && mode === "development" && !isPreview,
    ),
  },
  server: {
    host: "localhost",
    port: 5173,
    strictPort: true,
    forwardConsole: false,
  },
  test: { include: ["tests/unit/**/*.test.{ts,tsx}"], environment: "node" },
}));

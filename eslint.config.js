import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import hooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores([
    "dist/**",
    "test-results/**",
    "playwright-report/**",
    "coverage/**",
    ".release-work/**",
    "public/ocr/**",
  ]),
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: { "react-hooks": hooks },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["firebase", "firebase/*", "@firebase/*"],
              message: "Only the fixture adapter may access Firebase.",
            },
          ],
        },
      ],
      "no-console": "error",
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "ImportExpression[source.value=/^(@firebase|firebase)(\\/|$)/]",
          message:
            "Use the fixed-fixture adapter instead of importing Firebase dynamically.",
        },
      ],
    },
  },
  {
    files: ["src/ai/firebaseSample.ts"],
    rules: { "no-restricted-imports": "off" },
  },
]);

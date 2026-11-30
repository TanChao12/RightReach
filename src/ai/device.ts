export function textModelOptions() {
  return {
    expectedInputs: [{ type: "text" as const, languages: ["en"] }],
    expectedOutputs: [{ type: "text" as const, languages: ["en"] }],
  };
}

interface LanguageModelApi {
  availability(options: ReturnType<typeof textModelOptions>): Promise<string>;
  create: (...args: never[]) => unknown;
}

export function browserModel() {
  const api = (window as Window & { LanguageModel?: LanguageModelApi })
    .LanguageModel;
  return typeof api?.availability === "function" &&
    typeof api.create === "function"
    ? api
    : undefined;
}

export async function deviceAvailability() {
  const api = browserModel();
  if (!api) return "API absent";
  const value = await api.availability(textModelOptions());
  return ["available", "downloadable", "downloading", "unavailable"].includes(
    value,
  )
    ? value
    : "unknown";
}

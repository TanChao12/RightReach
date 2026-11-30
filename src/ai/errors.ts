export class DiagnosticError extends Error {}
export class AppCheckError extends DiagnosticError {}

export function explainFailure(error: unknown) {
  if (error instanceof DiagnosticError) return error.message;
  const details = error as {
    code?: unknown;
    customErrorData?: { status?: number };
  } | null;
  const status = details?.customErrorData?.status;
  const code = details?.code;
  if (status === 429)
    return "Quota reached. Wait for the project quota to reset before approving another run.";
  if (
    status === 401 ||
    status === 403 ||
    (typeof code === "string" && code.startsWith("appCheck/"))
  )
    return "Access denied. Verify App Check registration, the authorized origin and Firebase AI Logic access.";
  if (status === 404 || code === "no-model")
    return "Cloud model unavailable. Check the configured model for the Gemini Developer API.";
  if (code === "api-not-enabled")
    return "API unavailable. Check Firebase AI Logic setup and the browser’s on-device model readiness.";
  if (code === "unsupported")
    return "This browser or model does not support the requested operation.";
  if (code === "response-error")
    return "The model returned a blocked or unreadable response.";
  if (code === "fetch-error" || (status && status >= 500))
    return "Service request failed. Check the connection and service availability before trying again.";
  return "The diagnostic failed. Check configuration, device readiness and connectivity before starting a new run.";
}

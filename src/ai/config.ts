const settings: Record<
  "apiKey" | "projectId" | "appId" | "siteKey" | "cloudModel",
  string | undefined
> = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim(),
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim(),
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim(),
  siteKey: import.meta.env.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY?.trim(),
  cloudModel: import.meta.env.VITE_CLOUD_MODEL?.trim(),
};

export const diagnosticConfig =
  settings.apiKey &&
  settings.projectId &&
  settings.appId &&
  settings.siteKey &&
  settings.cloudModel
    ? Object.freeze({
        apiKey: settings.apiKey,
        projectId: settings.projectId,
        appId: settings.appId,
        siteKey: settings.siteKey,
        cloudModel: settings.cloudModel,
      })
    : null;

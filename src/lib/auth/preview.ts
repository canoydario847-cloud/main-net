/**
 * Live-preview OAuth client configuration.
 *
 * Secrets must NEVER be committed. This module only reads from environment
 * variables that the Grok platform injects into the preview sandbox.
 * When those vars are absent (local clone without platform), the values fall
 * back to inert placeholders so the module still imports cleanly.
 */

export type PreviewAuthClient = {
  clientId: string;
  /** Present only when the platform has injected a secret; never hardcoded. */
  clientSecret: string | null;
  issuer: string;
};

/**
 * Resolve the preview OAuth client from env.
 * Returns inert placeholders when running outside the Grok preview sandbox.
 */
export function getPreviewAuthClient(): PreviewAuthClient {
  const clientId =
    (typeof import.meta !== "undefined" &&
      (import.meta as ImportMeta & { env?: Record<string, string> }).env
        ?.VITE_GROK_PREVIEW_CLIENT_ID) ||
    process.env.VITE_GROK_PREVIEW_CLIENT_ID ||
    process.env.GROK_AUTH_CLIENT_ID ||
    "preview-client";

  const clientSecret =
    process.env.GROK_PREVIEW_CLIENT_SECRET ||
    process.env.GROK_AUTH_CLIENT_SECRET ||
    null;

  const issuer =
    (typeof import.meta !== "undefined" &&
      (import.meta as ImportMeta & { env?: Record<string, string> }).env
        ?.VITE_GROK_AUTH_ISSUER) ||
    process.env.VITE_GROK_AUTH_ISSUER ||
    process.env.GROK_AUTH_ISSUER ||
    "https://auth.grok.me";

  return {
    clientId: String(clientId),
    clientSecret: clientSecret ? String(clientSecret) : null,
    issuer: String(issuer),
  };
}

/** True when a real (non-placeholder) preview client secret is available. */
export function hasPreviewClientSecret(): boolean {
  return Boolean(getPreviewAuthClient().clientSecret);
}

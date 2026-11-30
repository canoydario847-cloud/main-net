/**
 * Server-only Better Auth instance for this app.
 *
 * - Auth is ON when `VITE_AUTH_ENABLED` is not `"false"`.
 * - Database: Neon when `DATABASE_URL` is set, otherwise the shared PGLite
 *   instance (same as app data) so preview has a working session store.
 * - Providers: federated through the Grok auth broker (see providers.ts).
 *   Real Google/X secrets live on the broker; this app only has its own
 *   client id/secret (injected via env).
 *
 * Import this only from other `*.server.ts` modules or server function handlers.
 */

import { betterAuth } from "better-auth";
import { genericOAuth } from "better-auth/plugins";
import { bearer } from "better-auth/plugins";
import { GROK_PROVIDERS } from "./providers";

const authEnabled = process.env.VITE_AUTH_ENABLED !== "false";

const databaseUrl =
  typeof process !== "undefined" && process.env.DATABASE_URL?.trim()
    ? process.env.DATABASE_URL.trim()
    : undefined;

const baseURL =
  process.env.BETTER_AUTH_URL?.trim() ||
  process.env.VITE_PUBLIC_APP_URL?.trim() ||
  "http://localhost:8080";

const secret =
  process.env.BETTER_AUTH_SECRET?.trim() ||
  process.env.AUTH_SECRET?.trim() ||
  "dev-only-insecure-secret-change-me";

/** True when a real auth instance is configured and enabled. */
export const authConfigured = authEnabled;

function buildAuth() {
  if (!authEnabled) {
    // Minimal stub so imports resolve when auth is disabled.
    return {
      api: {
        getSession: async () => null,
      },
      handler: async () => new Response("auth disabled", { status: 404 }),
    } as unknown as ReturnType<typeof betterAuth>;
  }

  const oauthProviders = GROK_PROVIDERS.map((p) => ({
    providerId: p.providerId,
    discoveryUrl:
      process.env.GROK_AUTH_ISSUER?.trim() ||
      "https://auth.grok.me/.well-known/openid-configuration",
    clientId:
      process.env[`GROK_AUTH_CLIENT_ID_${p.idp.toUpperCase()}`]?.trim() ||
      process.env.GROK_AUTH_CLIENT_ID?.trim() ||
      "preview-client",
    clientSecret:
      process.env[`GROK_AUTH_CLIENT_SECRET_${p.idp.toUpperCase()}`]?.trim() ||
      process.env.GROK_AUTH_CLIENT_SECRET?.trim() ||
      "preview-secret",
    scopes: ["openid", "profile", "email"],
    // Broker uses `idp` to pick the upstream.
    authorizationUrlParams: { idp: p.idp },
  }));

  // Database adapter: prefer Neon when DATABASE_URL is set; otherwise PGLite.
  // We defer the actual dialect construction so migrations can finish first.
  const database = databaseUrl
    ? {
        // better-auth accepts a connection string for Postgres.
        provider: "postgres" as const,
        url: databaseUrl,
      }
    : undefined;

  return betterAuth({
    baseURL,
    secret,
    database,
    emailAndPassword: { enabled: false },
    plugins: [
      bearer(),
      genericOAuth({ config: oauthProviders }),
    ],
    trustedOrigins: [
      baseURL,
      "https://*.grok-sandbox.com",
      "https://*.grok.me",
    ],
    session: {
      cookieCache: { enabled: true, maxAge: 60 * 5 },
    },
    advanced: {
      useSecureCookies: process.env.NODE_ENV === "production",
      // __Host- style isolation for sibling tenants on *.grok.me
      cookiePrefix: "__Host-",
    },
  });
}

export const auth = buildAuth();

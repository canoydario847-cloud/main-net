/**
 * Server-only helpers for the live-preview sign-in popup.
 *
 * The Vite plugin serves `/auth/popup` which 302s into the broker, then on
 * return renders a tiny completion page that postMessages the session bearer
 * back to the opener and closes itself.
 */

/**
 * HTML for the popup completion page. Posts the token (or error) to the opener
 * and closes the window.
 */
export function renderPopupCompletionPage(opts: {
  token: string | null;
  error?: string;
  origin: string;
}): string {
  const payload = JSON.stringify({
    source: "grok-auth-popup",
    token: opts.token,
    error: opts.error ?? null,
  });
  const safeOrigin = JSON.stringify(opts.origin);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Sign-in complete</title>
  <style>
    body { font-family: system-ui, sans-serif; display: grid; place-items: center; min-height: 100vh; margin: 0; background: #0a0a0a; color: #e5e5e5; }
    p { opacity: 0.7; }
  </style>
</head>
<body>
  <p>You can close this window.</p>
  <script>
    (function () {
      var payload = ${payload};
      var origin = ${safeOrigin};
      try {
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(payload, origin);
        }
      } catch (e) {}
      setTimeout(function () { window.close(); }, 200);
    })();
  </script>
</body>
</html>`;
}

/**
 * Build the broker authorization URL for a given providerId.
 * Used by the Vite plugin when serving `/auth/popup?providerId=…`.
 */
export function buildPopupAuthUrl(providerId: string, callbackURL: string): string {
  const base =
    process.env.GROK_AUTH_ISSUER?.trim() ||
    process.env.BETTER_AUTH_URL?.trim() ||
    "/api/auth";
  const url = new URL(
    base.endsWith("/") ? base + "oauth2/authorize" : base + "/oauth2/authorize",
    process.env.VITE_PUBLIC_APP_URL || "http://localhost:8080",
  );
  url.searchParams.set("providerId", providerId);
  url.searchParams.set("callbackURL", callbackURL);
  return url.toString();
}

/**
 * Entry point used by the Vite `authPopupPlugin` middleware.
 *
 * Flow:
 * 1. First hit with `?providerId=…` → 302 to the OAuth authorize URL (broker).
 * 2. Return from broker with session token (query or cookie) → completion HTML
 *    that postMessages the bearer to the opener and closes the popup.
 *
 * Outside a real broker environment this still returns a completion page so the
 * UI can recover instead of hanging on a blank popup.
 */
export async function handleAuthPopupRequest(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const origin = url.origin;
  const providerId = url.searchParams.get("providerId");
  const token =
    url.searchParams.get("token") ||
    url.searchParams.get("access_token") ||
    null;
  const error =
    url.searchParams.get("error") ||
    url.searchParams.get("error_description") ||
    undefined;

  // Completion path: broker redirected back with a token or error.
  if (token || error || url.searchParams.has("done")) {
    const html = renderPopupCompletionPage({
      token,
      error,
      origin,
    });
    return new Response(html, {
      status: 200,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  }

  // Start path: redirect into OAuth.
  if (providerId) {
    const callbackURL = `${origin}/auth/popup?done=1`;
    try {
      // Prefer Better Auth's own oauth2 redirect when available.
      const { auth, authConfigured } = await import("./server");
      if (authConfigured && auth?.api?.signInSocial) {
        // Generic OAuth path via better-auth client helper is client-side;
        // here we build a same-origin redirect into /api/auth.
        const authUrl = new URL("/api/auth/sign-in/oauth2", origin);
        authUrl.searchParams.set("providerId", providerId);
        authUrl.searchParams.set("callbackURL", callbackURL);
        return Response.redirect(authUrl.toString(), 302);
      }
    } catch {
      /* fall through to broker URL */
    }

    const brokerUrl = buildPopupAuthUrl(providerId, callbackURL);
    return Response.redirect(brokerUrl, 302);
  }

  // Missing providerId and no completion params.
  const html = renderPopupCompletionPage({
    token: null,
    error: "missing_provider",
    origin,
  });
  return new Response(html, {
    status: 400,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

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

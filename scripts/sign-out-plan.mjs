/**
 * Sign-out sequencing used by the auth client.
 * Extracted so the timing / failure rules can be unit-tested without a browser.
 *
 * - Live preview (bearer token): local clear is enough; always resolve.
 * - Deployed (HttpOnly cookie): the server must confirm; reject if the request fails
 *   so the UI can show an error and the visitor can retry.
 */

/**
 * Clear any prior session before starting a new sign-in.
 * Bounded timeout in the live preview so a hung request cannot leave the
 * already-opened popup hanging.
 */
export async function runPreSignInSignOut({
  livePreview,
  hasBearer,
  requestSignOut,
  clearToken,
}) {
  clearToken();
  if (!hasBearer && !livePreview) {
    // Deployed path with no local token — still ask the server to clear
    // any residual cookie so provider switching works.
    try {
      await withTimeout(requestSignOut(), 4_000);
    } catch {
      /* best-effort */
    }
    return;
  }
  if (livePreview) {
    try {
      await withTimeout(requestSignOut(), 1_500);
    } catch {
      /* local clear already done */
    }
    return;
  }
  await requestSignOut();
}

/**
 * Full sign-out used by UserButton / signOut().
 * - Live preview: clear local token + best-effort server call, then redirect.
 * - Deployed: server must succeed; otherwise reject so the control can retry.
 */
export async function runSignOut({
  livePreview,
  hasBearer,
  requestSignOut,
  clearToken,
  redirect,
}) {
  if (livePreview) {
    clearToken();
    try {
      await withTimeout(requestSignOut(), 1_500);
    } catch {
      /* local clear is sufficient */
    }
    redirect();
    return;
  }
  // Deployed: cookie is HttpOnly; only the server can end the session.
  await requestSignOut();
  clearToken();
  redirect();
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("sign-out timed out")), ms);
    promise.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });
}

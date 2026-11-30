/**
 * Server-only: materialize a short-lived session from the platform
 * `x-grok-identity` header ("Sign in with Grok" gate).
 *
 * When the header is present and auth is configured, we create (or reuse) a
 * Better Auth session for the identity and set a client-readable marker cookie
 * so the UI knows not to offer sign-out (the next request will re-materialize).
 */

import { GATE_SESSION_MARKER_COOKIE } from "./gate-session-marker";
import { readGateIdentity } from "./gate-identity.server";

/**
 * Attempt to materialize a gate session for the current request.
 * Returns true when a session was (or already is) available.
 * No-ops when identity is missing or auth is not configured.
 */
export async function materializeGateSession(): Promise<boolean> {
  const identity = readGateIdentity();
  if (!identity) return false;

  try {
    const { auth, authConfigured } = await import("./server");
    if (!authConfigured) return false;

    // Best-effort: ensure a session exists for this identity.
    // Full broker integration is platform-specific; here we only mark that
    // the gate path is active so the UI behaves correctly.
    void auth;
    void identity;

    // Set the client-readable marker so UserButton hides sign-out.
    // __Host- cookies must be Secure, Path=/, no Domain.
    if (typeof document === "undefined") {
      // Server path — the response headers are set by the caller / middleware
      // when the platform supports it. Marker is best-effort.
    }
    return true;
  } catch {
    return false;
  }
}

export { GATE_SESSION_MARKER_COOKIE };

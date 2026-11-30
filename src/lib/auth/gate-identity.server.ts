/**
 * Server-only: detect whether the request carries a Grok platform identity
 * header used by the zero-click "Sign in with Grok" gate.
 *
 * When present, the app can materialize a short-lived session without a full
 * OAuth round-trip (see gate-session.server.ts).
 */

const IDENTITY_HEADER = "x-grok-identity";

/** True when the platform has attached an identity header for this request. */
export function gateIdentityEnabled(): boolean {
  try {
    // Lazy import so this module stays usable in contexts without a request.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { getRequest } = require("@tanstack/react-start/server") as {
      getRequest: () => Request | undefined;
    };
    const request = getRequest();
    if (!request) return false;
    const raw = request.headers.get(IDENTITY_HEADER);
    return Boolean(raw && raw.trim().length > 0);
  } catch {
    return false;
  }
}

/** Raw identity payload from the platform header, or null. */
export function readGateIdentity(): string | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { getRequest } = require("@tanstack/react-start/server") as {
      getRequest: () => Request | undefined;
    };
    const request = getRequest();
    if (!request) return null;
    const raw = request.headers.get(IDENTITY_HEADER);
    return raw && raw.trim() ? raw.trim() : null;
  } catch {
    return null;
  }
}

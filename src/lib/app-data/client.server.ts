/**
 * Server-only helpers for calling external connectors (Google Drive, Calendar, …).
 *
 * The live Grok platform injects a short-lived connector access token into the
 * request. This module reads that token and forwards tool calls to the platform
 * connector gateway. Outside the platform the calls return a structured
 * "pending / login required" result so the UI can show a connect prompt.
 */

import {
  CONNECTOR_TOKEN_HEADER,
  CONNECTOR_TOKEN_PENDING_CODE,
  type CallToolOptions,
  type CallToolResult,
  type ToolArgs,
} from "./types";

/** Read the connector access token from the current request, if any. */
export function readConnectorToken(): string | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { getRequest } = require("@tanstack/react-start/server") as {
      getRequest: () => Request | undefined;
    };
    const request = getRequest();
    if (!request) return null;
    const header = request.headers.get(CONNECTOR_TOKEN_HEADER);
    if (header && header.trim()) return header.trim();
    // Also accept a query param used by some preview bridges.
    const url = new URL(request.url);
    const q = url.searchParams.get("connector_token");
    return q && q.trim() ? q.trim() : null;
  } catch {
    return null;
  }
}

/**
 * Call a connector tool on the platform gateway.
 * Returns a structured result; never throws for expected auth / pending states.
 */
export async function callConnectorTool<T = unknown>(
  tool: string,
  args: ToolArgs,
  options: CallToolOptions,
): Promise<CallToolResult<T>> {
  const token = options.token ?? readConnectorToken();

  if (!token) {
    return {
      ok: false,
      data: null,
      pending: true,
      errorMessage: CONNECTOR_TOKEN_PENDING_CODE,
      loginRequired: true,
      loginUrl: undefined,
    };
  }

  const gateway =
    process.env.GROK_CONNECTOR_GATEWAY_URL?.trim() ||
    process.env.CONNECTOR_GATEWAY_URL?.trim() ||
    null;

  if (!gateway) {
    // Outside the platform there is no gateway — surface as pending so the
    // UI can show a connect affordance without crashing.
    return {
      ok: false,
      data: null,
      pending: true,
      errorMessage: "connector_gateway_unavailable",
      loginRequired: false,
    };
  }

  try {
    const res = await fetch(`${gateway.replace(/\/$/, "")}/tools/${encodeURIComponent(tool)}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
        "x-connector-type": options.connectorType,
        ...(options.connectorCatalogId
          ? { "x-connector-catalog-id": options.connectorCatalogId }
          : {}),
      },
      body: JSON.stringify({ arguments: args }),
    });

    if (res.status === 401 || res.status === 403) {
      return {
        ok: false,
        data: null,
        loginRequired: true,
        errorMessage: "connector_unauthorized",
      };
    }

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return {
        ok: false,
        data: null,
        errorMessage: text || `connector_http_${res.status}`,
      };
    }

    const body = (await res.json()) as { data?: T; error?: string };
    if (body.error) {
      return { ok: false, data: null, errorMessage: body.error };
    }
    return { ok: true, data: (body.data ?? null) as T | null };
  } catch (err) {
    return {
      ok: false,
      data: null,
      errorMessage: err instanceof Error ? err.message : "connector_network_error",
    };
  }
}

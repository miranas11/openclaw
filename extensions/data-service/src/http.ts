/**
 * HTTP helpers for Data-Service API calls.
 */

import type { DataServiceConfig } from "./config.js";

/** Standard API response wrapper */
export type ApiResult = {
  success: boolean;
  data?: unknown;
  error?: string;
  status?: number;
};

/** Make a request to the Data-Service API. */
export async function makeDataServiceRequest(
  endpoint: string,
  options: {
    method?: "GET" | "POST" | "PUT" | "DELETE";
    body?: unknown;
    config: DataServiceConfig;
  },
): Promise<ApiResult> {
  const { method = "GET", body, config } = options;

  const url = `${config.url}${endpoint}`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  // Data-Service APIs are generally unauthenticated, but include server key if available
  if (config.serverKey) {
    headers["x-server-key"] = config.serverKey;
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), config.timeoutMs ?? 30000);

    const fetchOptions: RequestInit = {
      method,
      headers,
      signal: controller.signal,
    };

    if (body && method !== "GET") {
      fetchOptions.body = JSON.stringify(body);
    }

    const response = await fetch(url, fetchOptions);
    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown error");
      return {
        success: false,
        error: `HTTP ${response.status}: ${errorText}`,
        status: response.status,
      };
    }

    const data = await response.json().catch(() => null);
    return { success: true, data, status: response.status };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      success: false,
      error: message.includes("abort") ? "Request timed out" : message,
    };
  }
}

/**
 * Look up a user's connector_id from Data-Service.
 * Returns the connector_id if found, or null if not configured.
 */
export async function lookupUserConnector(
  connector: string,
  orgId: string,
  userId: string,
  config: DataServiceConfig,
  projectId?: string,
): Promise<{ connectorId: string | null; error?: string; notConfigured?: boolean }> {
  const query: Record<string, string> = { user_id: userId, category: connector };
  if (projectId) {
    query.projectID = projectId;
  }

  const endpoint = `/retrieve/connectors/${orgId}/on/query`;
  const result = await makeDataServiceRequest(endpoint, {
    method: "POST",
    body: {
      query,
      projection: { _id: 1, category: 1, name: 1, logo: 1, status: 1 },
    },
    config,
  });

  if (!result.success) {
    if (result.status === 404 || result.error?.toLowerCase().includes("not found")) {
      return { connectorId: null, notConfigured: true };
    }
    return { connectorId: null, error: result.error };
  }

  // Handle both direct array and wrapped { data: [...] } response formats
  const responseData = result.data;
  const connectors: Array<{ _id?: string; status?: string }> = Array.isArray(responseData)
    ? responseData
    : ((responseData as { data?: Array<{ _id?: string; status?: string }> })?.data ?? []);
  const active = connectors.find((c) => c.status === "active" || c.status === "ready" || c._id);

  if (!active?._id) {
    return { connectorId: null, notConfigured: true };
  }

  return { connectorId: active._id };
}

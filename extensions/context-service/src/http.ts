/**
 * HTTP helpers for Context-Service API calls.
 * Uses x-server-key header for service-to-service authentication.
 */

import type { ContextServiceConfig } from "./config.js";

/** Standard API response wrapper */
export type ApiResult = {
  success: boolean;
  data?: unknown;
  error?: string;
  status?: number;
};

const MISSING_SERVER_KEY_ERROR =
  "No server key configured. Set CONTEXT_SERVICE_SERVER_KEY environment variable.";

/**
 * Make an authenticated request to the Context-Service API.
 * Uses x-server-key header for authentication.
 */
export async function makeContextServiceRequest(
  endpoint: string,
  options: {
    method?: "GET" | "POST";
    body?: unknown;
    config: ContextServiceConfig;
  },
): Promise<ApiResult> {
  const { method = "POST", body, config } = options;

  if (!config.serverKey) {
    return { success: false, error: MISSING_SERVER_KEY_ERROR };
  }

  const url = `${config.url}${endpoint}`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "x-server-key": config.serverKey,
  };

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), config.timeoutMs ?? 120000);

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
      error: message.includes("abort")
        ? `Request timed out after ${(config.timeoutMs ?? 120000) / 1000}s`
        : message,
    };
  }
}

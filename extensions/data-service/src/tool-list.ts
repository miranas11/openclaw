/**
 * connector_list tool - List all available connector types from the system.
 */

import { jsonResult, readStringParam } from "openclaw/plugin-sdk";
import type { DataServiceConfig } from "./config.js";
import { makeDataServiceRequest } from "./http.js";
import { ConnectorListSchema } from "./schemas.js";

export function createConnectorListTool(config: DataServiceConfig) {
  return {
    label: "Connector List",
    name: "connector_list",
    description:
      "List all available connector types from the Wexa Data-Service. " +
      "Shows connectors that CAN be configured (not necessarily ones a user has). " +
      "Use connector_lookup to check if a specific user has a connector configured. " +
      "This is a read-only action.",
    parameters: ConnectorListSchema,
    execute: async (_toolCallId: string, args: unknown) => {
      const params = args as Record<string, unknown>;
      const category = readStringParam(params, "category", { required: false });

      const endpoint = category
        ? `/retrieve/all/connectors?search_key=${encodeURIComponent(category)}&limit=20`
        : "/retrieve/all/connectors?limit=50";

      const result = await makeDataServiceRequest(endpoint, { method: "GET", config });

      if (!result.success) {
        return jsonResult({ success: false, error: result.error });
      }

      // Trim response to essential fields only
      const raw = result.data as { data?: unknown[] } | unknown[];
      const items = Array.isArray(raw) ? raw : ((raw?.data ?? []) as unknown[]);
      const trimmed = (items as Array<Record<string, unknown>>).map((c) => ({
        name: c.name,
        description:
          typeof c.description === "string" ? c.description.slice(0, 200) : c.description,
        category: c.category,
        connector_type: c.connector_type,
        actions: Array.isArray(c.actions)
          ? (c.actions as Array<Record<string, unknown>>).map((a) => ({
              name: a.name,
              action: a.sort ?? a.name,
              description: a.description,
            }))
          : [],
        is_mcp: c.is_mcp ?? false,
      }));

      return jsonResult({
        success: true,
        description: "Available connector types that can be configured",
        total: trimmed.length,
        connectors: trimmed,
      });
    },
  };
}

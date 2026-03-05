/**
 * Data-Service Connector Plugin for OpenClaw
 *
 * Provides connector discovery and lookup tools for accessing the Wexa Data-Service API.
 *
 * ## Tools Provided
 *
 * - `connector_list` — List all available connector types in the system
 * - `connector_actions` — Get available actions for a specific connector type
 * - `connector_schema` — Get input/output schema for a specific action
 * - `connector_lookup` — Look up a user's configured connector to get the connector_id
 *
 * ## Environment Variables
 *
 * - `DATA_SERVICE_URL` — Base URL for the Data-Service API (default: http://localhost:4000)
 * - `DATA_SERVICE_SERVER_KEY` — Optional server key for system-level API calls
 */

import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import { resolveDataServiceConfig } from "./src/config.js";
import { createConnectorActionsTool } from "./src/tool-actions.js";
import { createConnectorListTool } from "./src/tool-list.js";
import { createConnectorLookupTool } from "./src/tool-lookup.js";
import { createConnectorSchemaTool } from "./src/tool-schema.js";

/** Tool names registered by this plugin */
const TOOL_NAMES = [
  "connector_list",
  "connector_actions",
  "connector_schema",
  "connector_lookup",
] as const;

const dataServicePlugin = {
  id: "data-service",
  name: "Data-Service Connectors",
  description: "Connector discovery and lookup tools for the Wexa Data-Service API",

  register(api: OpenClawPluginApi) {
    const config = resolveDataServiceConfig(api.pluginConfig);

    if (!config.enabled) {
      console.log("[data-service] Plugin disabled (set DATA_SERVICE_URL to enable)");
      return;
    }

    console.log(`[data-service] Registering plugin (url: ${config.url})`);

    // Tool registration
    api.registerTool(
      () => {
        return [
          createConnectorListTool(config),
          createConnectorActionsTool(config),
          createConnectorSchemaTool(config),
          createConnectorLookupTool(config),
        ];
      },
      { names: [...TOOL_NAMES] },
    );

    console.log(`[data-service] Registered ${TOOL_NAMES.length} tools: ${TOOL_NAMES.join(", ")}`);

    // Gateway method for status
    api.registerGatewayMethod("data-service.status", ({ respond }) => {
      respond(true, {
        status: "ok",
        enabled: config.enabled,
        url: config.url,
        hasServerKey: !!config.serverKey,
        tools: [...TOOL_NAMES],
      });
    });
  },
};

export default dataServicePlugin;

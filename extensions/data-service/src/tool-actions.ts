/**
 * connector_actions tool - Get available actions for a specific connector type.
 */

import { jsonResult, readStringParam } from "openclaw/plugin-sdk";
import type { DataServiceConfig } from "./config.js";
import { makeDataServiceRequest } from "./http.js";
import { ConnectorActionsSchema } from "./schemas.js";

export function createConnectorActionsTool(config: DataServiceConfig) {
  return {
    label: "Connector Actions",
    name: "connector_actions",
    description:
      "Get available actions for a specific connector type. " +
      "Returns action names, descriptions, and required input parameters. " +
      "Use this to discover what actions a connector supports. " +
      "This is a read-only action.",
    parameters: ConnectorActionsSchema,
    execute: async (_toolCallId: string, args: unknown) => {
      const params = args as Record<string, unknown>;
      const connector = readStringParam(params, "connector", { required: true });

      // First, discover the connector
      const endpoint = `/retrieve/all/connectors?search_key=${encodeURIComponent(connector)}&limit=10`;
      const result = await makeDataServiceRequest(endpoint, { method: "GET", config });

      if (!result.success) {
        return jsonResult({ success: false, connector, error: result.error });
      }

      const responseData = result.data as {
        data?: Array<{
          category?: string;
          actions?: Array<{ name?: string; sort?: string; description?: string }>;
        }>;
      };
      const connectors = responseData?.data ?? [];
      const matchingConnector = connectors.find(
        (c) => c.category?.toLowerCase() === connector.toLowerCase(),
      );

      if (!matchingConnector) {
        return jsonResult({
          success: false,
          connector,
          error: `Connector "${connector}" not found. Use connector_list to see available connectors.`,
        });
      }

      // Fetch schema for each action
      const actionsWithSchema: Array<Record<string, unknown>> = [];
      for (const action of matchingConnector.actions ?? []) {
        const actionName = action.sort ?? action.name?.toLowerCase();
        if (!actionName) continue;

        const schemaEndpoint = `/actions/${connector}/${actionName}`;
        const schemaResult = await makeDataServiceRequest(schemaEndpoint, {
          method: "GET",
          config,
        });

        if (schemaResult.success && schemaResult.data) {
          const schemaData = schemaResult.data as {
            input?: {
              fields?: Array<{
                required?: boolean;
                field_id?: string;
                label?: string;
                type?: string;
                description?: string;
              }>;
            };
            description?: string;
          };
          const fields = schemaData.input?.fields ?? [];
          actionsWithSchema.push({
            name: action.name,
            action: actionName,
            description: schemaData.description ?? action.description,
            required_fields: fields.filter((f) => f.required),
            optional_fields: fields.filter((f) => !f.required),
          });
        } else {
          actionsWithSchema.push({
            name: action.name,
            action: actionName,
            description: action.description,
            note: "Could not fetch detailed schema.",
          });
        }
      }

      return jsonResult({ success: true, connector, actions: actionsWithSchema });
    },
  };
}

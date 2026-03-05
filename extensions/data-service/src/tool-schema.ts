/**
 * connector_schema tool - Get the input/output schema for a specific connector action.
 */

import { jsonResult, readStringParam } from "openclaw/plugin-sdk";
import type { DataServiceConfig } from "./config.js";
import { makeDataServiceRequest } from "./http.js";
import { ConnectorSchemaSchema } from "./schemas.js";

export function createConnectorSchemaTool(config: DataServiceConfig) {
  return {
    label: "Connector Schema",
    name: "connector_schema",
    description:
      "Get the required input fields for a specific connector action. " +
      "Returns the input schema (required and optional fields) and output schema. " +
      "Use this when you need to know what parameters an action requires. " +
      "This is a read-only action.",
    parameters: ConnectorSchemaSchema,
    execute: async (_toolCallId: string, args: unknown) => {
      const params = args as Record<string, unknown>;
      const connector = readStringParam(params, "connector", { required: true });
      const action = readStringParam(params, "action", { required: true });

      const endpoint = `/actions/${connector}/${action}`;
      const result = await makeDataServiceRequest(endpoint, { method: "GET", config });

      if (!result.success) {
        return jsonResult({ success: false, connector, action, error: result.error });
      }

      const data = result.data as {
        description?: string;
        input?: { fields?: Array<Record<string, unknown>> };
        output?: { fields?: Array<Record<string, unknown>> };
      };

      const inputFields = data.input?.fields ?? [];
      const outputFields = data.output?.fields ?? [];

      return jsonResult({
        success: true,
        connector,
        action,
        description: data.description,
        input: {
          required_fields: inputFields.filter((f) => f.required),
          optional_fields: inputFields.filter((f) => !f.required),
        },
        output: {
          fields: outputFields,
        },
      });
    },
  };
}

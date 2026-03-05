/**
 * connector_lookup tool - Look up a user's configured connector to get the connector_id.
 */

import { jsonResult, readStringParam } from "openclaw/plugin-sdk";
import type { DataServiceConfig } from "./config.js";
import { lookupUserConnector } from "./http.js";
import { ConnectorLookupSchema } from "./schemas.js";

export function createConnectorLookupTool(config: DataServiceConfig) {
  return {
    label: "Connector Lookup",
    name: "connector_lookup",
    description:
      "Look up a user's configured connector to get the connector_id. " +
      "This checks if a specific user has configured and connected a connector type. " +
      "Returns the connector_id if configured, or an error if not. " +
      "This is required before using connector_regenerate_ontology or connector_start_ingestion. " +
      "This is a read-only action.",
    parameters: ConnectorLookupSchema,
    execute: async (_toolCallId: string, args: unknown) => {
      const params = args as Record<string, unknown>;
      const connector = readStringParam(params, "connector", { required: true });
      const orgId = readStringParam(params, "org_id", { required: true });
      const userId = readStringParam(params, "user_id", { required: true });
      const projectId = readStringParam(params, "project_id", { required: false });

      const result = await lookupUserConnector(connector, orgId, userId, config, projectId);

      if (result.error) {
        return jsonResult({
          success: false,
          connector,
          org_id: orgId,
          user_id: userId,
          error: result.error,
        });
      }

      if (result.notConfigured || !result.connectorId) {
        return jsonResult({
          success: false,
          connector,
          org_id: orgId,
          user_id: userId,
          not_configured: true,
          error: `The user has not configured the "${connector}" connector. Please connect ${connector} through the Wexa dashboard first.`,
        });
      }

      return jsonResult({
        success: true,
        connector,
        org_id: orgId,
        user_id: userId,
        connector_id: result.connectorId,
        message: `Found configured ${connector} connector.`,
      });
    },
  };
}

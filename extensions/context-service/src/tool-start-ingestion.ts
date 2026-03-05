/**
 * connector_start_ingestion tool - Start data ingestion workflows for a connector.
 */

import { jsonResult, readStringParam } from "openclaw/plugin-sdk";
import type { ContextServiceConfig } from "./config.js";
import { makeContextServiceRequest } from "./http.js";
import { StartIngestionSchema } from "./schemas.js";

export function createStartIngestionTool(config: ContextServiceConfig) {
  return {
    label: "Start Ingestion",
    name: "connector_start_ingestion",
    description:
      "Start data ingestion workflows for all pull actions of a connector. " +
      "This should be called after the ontology regeneration workflow completes. " +
      "It starts one ingestion workflow per enabled pull action. " +
      "Returns the count of started workflows.",
    parameters: StartIngestionSchema,
    execute: async (_toolCallId: string, args: unknown) => {
      const params = args as Record<string, unknown>;
      const projectId = readStringParam(params, "project_id", { required: true });
      const connectorId = readStringParam(params, "connector_id", { required: true });

      const endpoint = `/api/v1/projects/${projectId}/connectors/${connectorId}/workers/start`;

      const result = await makeContextServiceRequest(endpoint, {
        method: "POST",
        body: {},
        config,
      });

      if (!result.success) {
        return jsonResult({
          success: false,
          project_id: projectId,
          connector_id: connectorId,
          error: result.error,
        });
      }

      const data = result.data as {
        status?: string;
        count?: number;
        message?: string;
        errors?: string[];
      };

      const count = data.count ?? 0;
      const status = data.status ?? "unknown";

      if (status === "no_actions" || count === 0) {
        return jsonResult({
          success: true,
          project_id: projectId,
          connector_id: connectorId,
          status: "no_actions",
          count: 0,
          message: data.message ?? "No enabled pull actions found for this connector",
        });
      }

      return jsonResult({
        success: true,
        project_id: projectId,
        connector_id: connectorId,
        status: data.status ?? "started",
        count,
        message: data.message ?? `Started ${count} ingestion workflow(s)`,
        errors: data.errors,
      });
    },
  };
}

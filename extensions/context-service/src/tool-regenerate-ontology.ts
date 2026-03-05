/**
 * connector_regenerate_ontology tool - Start ontology regeneration workflow.
 */

import { jsonResult, readStringParam } from "openclaw/plugin-sdk";
import type { ContextServiceConfig } from "./config.js";
import { makeContextServiceRequest } from "./http.js";
import { RegenerateOntologySchema } from "./schemas.js";

export function createRegenerateOntologyTool(config: ContextServiceConfig) {
  return {
    label: "Regenerate Ontology",
    name: "connector_regenerate_ontology",
    description:
      "Start the ontology regeneration workflow for a connector. " +
      "This creates a new ontology schema from the connector's actions using LLM analysis. " +
      "The workflow runs asynchronously - use connector_poll_workflow to wait for completion. " +
      "Returns a workflowId that can be used to track progress.",
    parameters: RegenerateOntologySchema,
    execute: async (_toolCallId: string, args: unknown) => {
      const params = args as Record<string, unknown>;
      const projectId = readStringParam(params, "project_id", { required: true });
      const connectorId = readStringParam(params, "connector_id", { required: true });

      const endpoint = `/api/v1/dataservice/projects/${projectId}/connectors/${connectorId}/regenerate-ontology`;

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
        workflowId?: string;
        message?: string;
        status?: string;
      };

      return jsonResult({
        success: true,
        project_id: projectId,
        connector_id: connectorId,
        workflow_id: data.workflowId,
        status: data.status ?? "running",
        message: data.message ?? "Ontology regeneration workflow started",
        next_step: "Use connector_poll_workflow to wait for completion",
      });
    },
  };
}

/**
 * intelligence_generate tool - Trigger intelligence generation workflow for a project.
 *
 * Starts a Temporal workflow that analyzes the entire Neo4j graph for a project:
 * creates CanonicalPerson nodes, calculates relationship scores, extracts
 * actionable intelligence from messages, and generates LLM-powered strategic reports.
 */

import { jsonResult, readStringParam } from "openclaw/plugin-sdk";
import type { ContextServiceConfig } from "./config.js";
import { makeContextServiceRequest } from "./http.js";
import { IntelligenceGenerateSchema } from "./schemas.js";

export function createIntelligenceGenerateTool(config: ContextServiceConfig) {
  return {
    label: "Generate Intelligence",
    name: "intelligence_generate",
    description:
      "Start an intelligence generation workflow for a project. " +
      "This triggers a multi-step analysis of the project's knowledge graph: " +
      "person deduplication, relationship scoring, interaction analysis, fact extraction, " +
      "LLM-powered strategic report generation, and actionable intelligence extraction. " +
      "The workflow runs asynchronously — use intelligence_poll_status to wait for completion. " +
      "Returns a workflow_id that can be used to track progress.",
    parameters: IntelligenceGenerateSchema,
    execute: async (_toolCallId: string, args: unknown) => {
      const params = args as Record<string, unknown>;
      const userId = readStringParam(params, "user_id", { required: true });
      const projectId = readStringParam(params, "project_id", { required: true });
      const organizationId = readStringParam(params, "organization_id", { required: false });

      const endpoint = "/api/v1/graph/intelligence/create";

      const body: Record<string, string> = {
        user_id: userId,
        project_id: projectId,
      };

      if (organizationId) {
        body.organization_id = organizationId;
      }

      const result = await makeContextServiceRequest(endpoint, {
        method: "POST",
        body,
        config,
      });

      if (!result.success) {
        return jsonResult({
          success: false,
          user_id: userId,
          project_id: projectId,
          error: result.error,
        });
      }

      const data = result.data as {
        workflow_id?: string;
        run_id?: string;
        status?: string;
        message?: string;
      };

      return jsonResult({
        success: true,
        user_id: userId,
        project_id: projectId,
        workflow_id: data.workflow_id,
        run_id: data.run_id,
        status: data.status ?? "started",
        message: data.message ?? "Intelligence generation workflow started",
        next_step: "Use intelligence_poll_status with the workflow_id to wait for completion",
      });
    },
  };
}

/**
 * intelligence_get_insights tool - Fetch all intelligence data for a project.
 *
 * Returns the full intelligence snapshot: people with context summaries,
 * communication patterns, tasks, insights, facts, relationship map, and
 * an LLM-generated project summary.
 */

import { jsonResult, readStringParam } from "openclaw/plugin-sdk";
import type { ContextServiceConfig } from "./config.js";
import { makeContextServiceRequest } from "./http.js";
import { IntelligenceGetInsightsSchema } from "./schemas.js";

export function createIntelligenceGetInsightsTool(config: ContextServiceConfig) {
  return {
    label: "Get Intelligence Insights",
    name: "intelligence_get_insights",
    description:
      "Get all intelligence data for a project. Returns people with context summaries, " +
      "communication patterns, extracted tasks, behavioral insights, facts, " +
      "relationship map, and an LLM-generated project summary. " +
      "This is a read-only action that retrieves previously generated intelligence.",
    parameters: IntelligenceGetInsightsSchema,
    execute: async (_toolCallId: string, args: unknown) => {
      const params = args as Record<string, unknown>;
      const projectId = readStringParam(params, "project_id", { required: true });

      const endpoint = `/api/v1/projects/${projectId}/intelligence/insights`;

      const result = await makeContextServiceRequest(endpoint, {
        method: "GET",
        config,
      });

      if (!result.success) {
        return jsonResult({
          success: false,
          project_id: projectId,
          error: result.error,
        });
      }

      const data = result.data as {
        project_id?: string;
        generated_at?: string;
        people?: Array<Record<string, unknown>>;
        communication_patterns?: Record<string, unknown>;
        tasks?: Array<Record<string, unknown>>;
        insights?: Array<Record<string, unknown>>;
        facts?: Array<Record<string, unknown>>;
        relationship_map?: Array<Record<string, unknown>>;
        summary?: string;
        total_nodes?: number;
        data_sources?: number;
      };

      return jsonResult({
        success: true,
        project_id: projectId,
        generated_at: data.generated_at,
        people: data.people,
        people_count: data.people?.length ?? 0,
        communication_patterns: data.communication_patterns,
        tasks: data.tasks,
        tasks_count: data.tasks?.length ?? 0,
        insights: data.insights,
        insights_count: data.insights?.length ?? 0,
        facts: data.facts,
        facts_count: data.facts?.length ?? 0,
        relationship_map: data.relationship_map,
        relationships_count: data.relationship_map?.length ?? 0,
        summary: data.summary,
        total_nodes: data.total_nodes,
        data_sources: data.data_sources,
      });
    },
  };
}

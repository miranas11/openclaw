/**
 * intelligence_get_actionable tool - Fetch actionable intelligence items for a project.
 *
 * Returns urgent tasks, pending questions, recent insights, and persons
 * needing attention — the items that require immediate user action.
 */

import { jsonResult, readStringParam } from "openclaw/plugin-sdk";
import type { ContextServiceConfig } from "./config.js";
import { makeContextServiceRequest } from "./http.js";
import { IntelligenceGetActionableSchema } from "./schemas.js";

export function createIntelligenceGetActionableTool(config: ContextServiceConfig) {
  return {
    label: "Get Actionable Intelligence",
    name: "intelligence_get_actionable",
    description:
      "Get actionable intelligence items for a project. Returns urgent tasks, " +
      "pending questions, recent insights, and persons needing attention. " +
      "These are items extracted from conversations that require user action. " +
      "This is a read-only action that retrieves previously extracted intelligence.",
    parameters: IntelligenceGetActionableSchema,
    execute: async (_toolCallId: string, args: unknown) => {
      const params = args as Record<string, unknown>;
      const projectId = readStringParam(params, "project_id", { required: true });

      const endpoint = `/api/v1/graph/intelligence/project/${projectId}/actionable`;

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
        urgent_tasks?: Array<Record<string, unknown>>;
        urgent_tasks_count?: number;
        pending_questions?: Array<Record<string, unknown>>;
        pending_questions_count?: number;
        recent_insights?: Array<Record<string, unknown>>;
        recent_insights_count?: number;
        persons_needing_attention?: Array<Record<string, unknown>>;
        attention_count?: number;
      };

      return jsonResult({
        success: true,
        project_id: projectId,
        urgent_tasks: data.urgent_tasks,
        urgent_tasks_count: data.urgent_tasks_count ?? data.urgent_tasks?.length ?? 0,
        pending_questions: data.pending_questions,
        pending_questions_count:
          data.pending_questions_count ?? data.pending_questions?.length ?? 0,
        recent_insights: data.recent_insights,
        recent_insights_count: data.recent_insights_count ?? data.recent_insights?.length ?? 0,
        persons_needing_attention: data.persons_needing_attention,
        attention_count: data.attention_count ?? data.persons_needing_attention?.length ?? 0,
      });
    },
  };
}

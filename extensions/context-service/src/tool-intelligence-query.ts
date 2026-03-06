/**
 * intelligence_query tool - Natural language query against the knowledge graph.
 *
 * Translates a natural language question into graph queries, runs them against
 * Neo4j, and returns an LLM-generated answer grounded in the graph data.
 * Also returns matched skills and the ontology paths used.
 */

import { jsonResult, readStringParam, readNumberParam } from "openclaw/plugin-sdk";
import type { ContextServiceConfig } from "./config.js";
import { makeContextServiceRequest } from "./http.js";
import { IntelligenceQuerySchema } from "./schemas.js";

export function createIntelligenceQueryTool(config: ContextServiceConfig) {
  return {
    label: "Query Intelligence",
    name: "intelligence_query",
    description:
      "Run a natural language query against the project's knowledge graph. " +
      "Translates the question into graph queries, searches the Neo4j knowledge graph, " +
      "and returns an LLM-generated answer grounded in the data. " +
      "Examples: 'Who are the most active people?', 'What tasks are pending?', " +
      "'What do we know about John Doe?', 'What are the key topics discussed?'. " +
      "This is a read-only action.",
    parameters: IntelligenceQuerySchema,
    execute: async (_toolCallId: string, args: unknown) => {
      const params = args as Record<string, unknown>;
      const projectId = readStringParam(params, "project_id", { required: true });
      const query = readStringParam(params, "query", { required: true });
      const limit = readNumberParam(params, "limit", { required: false });

      const endpoint = `/api/v1/projects/${projectId}/intelligence/query`;

      const body: Record<string, unknown> = { query };
      if (limit) {
        body.limit = limit;
      }

      const result = await makeContextServiceRequest(endpoint, {
        method: "POST",
        body,
        config,
      });

      if (!result.success) {
        return jsonResult({
          success: false,
          project_id: projectId,
          query,
          error: result.error,
        });
      }

      const data = result.data as {
        project_id?: string;
        query?: string;
        intent?: string;
        confidence?: number;
        data?: Record<string, unknown>;
        answer?: string;
        ontology_used?: {
          connectors_used?: string[];
          labels_searched?: string[];
          traversal_paths?: string[];
        };
        results?: Array<{
          label?: string;
          count?: number;
          items?: unknown[];
        }>;
        matched_skills?: Array<Record<string, unknown>>;
        nodes_scanned?: number;
        processing_time?: string;
      };

      return jsonResult({
        success: true,
        project_id: projectId,
        query,
        intent: data.intent,
        confidence: data.confidence,
        answer: data.answer,
        results: data.results,
        results_count: data.results?.length ?? 0,
        matched_skills: data.matched_skills,
        ontology_used: data.ontology_used,
        nodes_scanned: data.nodes_scanned,
        processing_time: data.processing_time,
      });
    },
  };
}

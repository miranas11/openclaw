/**
 * intelligence_poll_status tool - Poll an intelligence generation workflow until completion.
 *
 * Polls the workflow status at regular intervals until it reaches a terminal state.
 * Returns the full intelligence report when the workflow completes, including
 * key insights, network metrics, tasks extracted, and relationship analysis.
 */

import { jsonResult, readStringParam, readNumberParam } from "openclaw/plugin-sdk";
import type { ContextServiceConfig } from "./config.js";
import { makeContextServiceRequest } from "./http.js";
import { IntelligencePollStatusSchema } from "./schemas.js";

/** Terminal workflow statuses for intelligence generation */
const TERMINAL_STATUSES = ["completed", "failed", "canceled", "terminated", "timed_out"];

function isTerminalStatus(status: string): boolean {
  const normalized = status.toLowerCase().replace(/[_\s-]/g, "");
  return TERMINAL_STATUSES.some((ts) => normalized.includes(ts.replace(/_/g, "")));
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function createIntelligencePollStatusTool(config: ContextServiceConfig) {
  return {
    label: "Poll Intelligence Status",
    name: "intelligence_poll_status",
    description:
      "Poll an intelligence generation workflow until it completes or fails. " +
      "Use this after intelligence_generate to wait for the analysis to finish. " +
      "The tool polls the workflow status at regular intervals until a terminal status is reached. " +
      "Returns the full intelligence report on completion, including key insights, " +
      "network metrics, total persons, interactions, and relationships analyzed.",
    parameters: IntelligencePollStatusSchema,
    execute: async (_toolCallId: string, args: unknown) => {
      const params = args as Record<string, unknown>;
      const workflowId = readStringParam(params, "workflow_id", { required: true });
      const pollIntervalSeconds =
        readNumberParam(params, "poll_interval_seconds", { required: false }) ?? 5;
      const maxWaitSeconds =
        readNumberParam(params, "max_wait_seconds", { required: false }) ?? 300;

      const endpoint = `/api/v1/graph/intelligence/status/${workflowId}`;
      const startTime = Date.now();
      const maxWaitMs = maxWaitSeconds * 1000;
      let pollCount = 0;

      while (Date.now() - startTime < maxWaitMs) {
        pollCount++;
        const result = await makeContextServiceRequest(endpoint, {
          method: "GET",
          config,
        });

        if (!result.success) {
          if (result.status === 404) {
            return jsonResult({
              success: false,
              workflow_id: workflowId,
              error: `Intelligence workflow not found: ${workflowId}`,
              poll_count: pollCount,
            });
          }
          // Transient errors — keep polling
          console.log(`[context-service] Intelligence poll ${pollCount} failed: ${result.error}`);
          await sleep(pollIntervalSeconds * 1000);
          continue;
        }

        const data = result.data as {
          workflow_id?: string;
          status?: string;
          progress?: number;
          message?: string;
          result?: {
            user_id?: string;
            project_id?: string;
            organization_id?: string;
            total_persons?: number;
            total_interactions?: number;
            total_relationships?: number;
            total_facts?: number;
            key_insights?: string[];
            network_metrics?: Record<string, unknown>;
            generated_at?: string;
            tasks_extracted?: number;
            questions_extracted?: number;
            insights_generated?: number;
            person_contexts_updated?: number;
            masternode_scores_calculated?: number;
            top_relationships?: string[];
            average_relationship_score?: number;
          };
        };

        const status = data.status ?? "unknown";

        if (isTerminalStatus(status)) {
          const isSuccess = status.toLowerCase().includes("completed");
          return jsonResult({
            success: isSuccess,
            workflow_id: workflowId,
            status,
            progress: data.progress ?? (isSuccess ? 100 : undefined),
            result: data.result,
            poll_count: pollCount,
            total_wait_seconds: Math.round((Date.now() - startTime) / 1000),
            message: isSuccess
              ? "Intelligence generation completed successfully"
              : `Intelligence generation ended with status: ${status}`,
          });
        }

        // Still running
        console.log(
          `[context-service] Intelligence poll ${pollCount}: status=${status}, progress=${data.progress ?? "?"}%, waiting ${pollIntervalSeconds}s...`,
        );
        await sleep(pollIntervalSeconds * 1000);
      }

      // Timeout reached
      return jsonResult({
        success: false,
        workflow_id: workflowId,
        error: `Polling timed out after ${maxWaitSeconds} seconds`,
        poll_count: pollCount,
        hint: "The intelligence generation is still running. You can call this tool again with a longer max_wait_seconds.",
      });
    },
  };
}

/**
 * connector_poll_workflow tool - Poll a workflow until it reaches a terminal status.
 */

import { jsonResult, readStringParam, readNumberParam } from "openclaw/plugin-sdk";
import type { ContextServiceConfig } from "./config.js";
import { makeContextServiceRequest } from "./http.js";
import { PollWorkflowSchema } from "./schemas.js";

/** Terminal workflow statuses (polling stops when one of these is reached) */
const TERMINAL_STATUSES = [
  "WORKFLOW_EXECUTION_STATUS_COMPLETED",
  "WORKFLOW_EXECUTION_STATUS_FAILED",
  "WORKFLOW_EXECUTION_STATUS_CANCELED",
  "WORKFLOW_EXECUTION_STATUS_TERMINATED",
  "WORKFLOW_EXECUTION_STATUS_TIMED_OUT",
  "COMPLETED",
  "FAILED",
  "CANCELED",
  "TERMINATED",
  "TIMED_OUT",
];

function isTerminalStatus(status: string): boolean {
  return TERMINAL_STATUSES.some(
    (ts) => status.toUpperCase().includes(ts) || ts.includes(status.toUpperCase()),
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function createPollWorkflowTool(config: ContextServiceConfig) {
  return {
    label: "Poll Workflow",
    name: "connector_poll_workflow",
    description:
      "Poll a workflow until it completes or fails. " +
      "Use this after connector_regenerate_ontology to wait for the ontology to be generated. " +
      "The tool polls the workflow status at regular intervals until a terminal status is reached. " +
      "Returns the final workflow status and details.",
    parameters: PollWorkflowSchema,
    execute: async (_toolCallId: string, args: unknown) => {
      const params = args as Record<string, unknown>;
      const workflowId = readStringParam(params, "workflow_id", { required: true });
      const pollIntervalSeconds =
        readNumberParam(params, "poll_interval_seconds", { required: false }) ?? 5;
      const maxWaitSeconds =
        readNumberParam(params, "max_wait_seconds", { required: false }) ?? 300;

      const endpoint = `/api/v1/workflows/${workflowId}`;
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
          // If we get a 404, the workflow might not exist
          if (result.status === 404) {
            return jsonResult({
              success: false,
              workflow_id: workflowId,
              error: `Workflow not found: ${workflowId}`,
              poll_count: pollCount,
            });
          }
          // For other errors, keep polling (might be transient)
          console.log(`[context-service] Poll ${pollCount} failed: ${result.error}`);
          await sleep(pollIntervalSeconds * 1000);
          continue;
        }

        const data = result.data as {
          workflow_id?: string;
          status?: string;
          workflow_type?: string;
          execution_time_ms?: number;
          memo?: Record<string, unknown>;
          close_time?: string;
          history_length?: number;
          pending_activities?: Array<Record<string, unknown>>;
        };

        const status = data.status ?? "UNKNOWN";

        // Check if terminal status reached
        if (isTerminalStatus(status)) {
          const isSuccess = status.toUpperCase().includes("COMPLETED");
          return jsonResult({
            success: isSuccess,
            workflow_id: workflowId,
            status,
            workflow_type: data.workflow_type,
            execution_time_ms: data.execution_time_ms,
            memo: data.memo,
            poll_count: pollCount,
            total_wait_seconds: Math.round((Date.now() - startTime) / 1000),
            message: isSuccess
              ? "Workflow completed successfully"
              : `Workflow ended with status: ${status}`,
          });
        }

        // Still running, wait and poll again
        console.log(
          `[context-service] Poll ${pollCount}: status=${status}, waiting ${pollIntervalSeconds}s...`,
        );
        await sleep(pollIntervalSeconds * 1000);
      }

      // Timeout reached
      return jsonResult({
        success: false,
        workflow_id: workflowId,
        error: `Polling timed out after ${maxWaitSeconds} seconds`,
        poll_count: pollCount,
        hint: "The workflow is still running. You can call this tool again with a longer max_wait_seconds.",
      });
    },
  };
}

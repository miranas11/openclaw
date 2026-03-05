/**
 * Context-Service Ontology & Ingestion Plugin for OpenClaw
 *
 * Provides tools for ontology regeneration and data ingestion management.
 *
 * ## Tools Provided
 *
 * - `connector_regenerate_ontology` — Start ontology regeneration workflow
 * - `connector_poll_workflow` — Poll a workflow until it reaches terminal status
 * - `connector_start_ingestion` — Start ingestion workflows for all pull actions
 *
 * ## Authentication
 *
 * Uses x-server-key header for service-to-service authentication.
 * No JWT or session context required.
 *
 * ## Environment Variables
 *
 * - `CONTEXT_SERVICE_URL` — Base URL for the Context-Service API (default: http://localhost:6100)
 * - `CONTEXT_SERVICE_SERVER_KEY` — Server key for authentication (required)
 */

import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import { resolveContextServiceConfig } from "./src/config.js";
import { createPollWorkflowTool } from "./src/tool-poll-workflow.js";
import { createRegenerateOntologyTool } from "./src/tool-regenerate-ontology.js";
import { createStartIngestionTool } from "./src/tool-start-ingestion.js";

/** Tool names registered by this plugin */
const TOOL_NAMES = [
  "connector_regenerate_ontology",
  "connector_poll_workflow",
  "connector_start_ingestion",
] as const;

const contextServicePlugin = {
  id: "context-service",
  name: "Context-Service Ontology & Ingestion",
  description: "Ontology regeneration, workflow polling, and ingestion tools",

  register(api: OpenClawPluginApi) {
    const config = resolveContextServiceConfig(api.pluginConfig);

    if (!config.enabled) {
      console.log("[context-service] Plugin disabled (set CONTEXT_SERVICE_URL to enable)");
      return;
    }

    if (!config.serverKey) {
      console.warn(
        "[context-service] No server key configured - tools will fail without CONTEXT_SERVICE_SERVER_KEY",
      );
    }

    console.log(`[context-service] Registering plugin (url: ${config.url})`);

    // Tool registration
    api.registerTool(
      () => {
        return [
          createRegenerateOntologyTool(config),
          createPollWorkflowTool(config),
          createStartIngestionTool(config),
        ];
      },
      { names: [...TOOL_NAMES] },
    );

    console.log(
      `[context-service] Registered ${TOOL_NAMES.length} tools: ${TOOL_NAMES.join(", ")}`,
    );

    // Gateway method for status
    api.registerGatewayMethod("context-service.status", ({ respond }) => {
      respond(true, {
        status: "ok",
        enabled: config.enabled,
        url: config.url,
        hasServerKey: !!config.serverKey,
        timeoutMs: config.timeoutMs,
        tools: [...TOOL_NAMES],
      });
    });
  },
};

export default contextServicePlugin;

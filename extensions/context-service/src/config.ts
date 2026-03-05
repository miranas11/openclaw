/**
 * Configuration for the Context-Service ontology and ingestion tools.
 */

export type ContextServiceConfig = {
  /** Enable/disable the Context-Service tools */
  enabled: boolean;
  /** Base URL for the Context-Service API */
  url: string;
  /** Server key for authentication (x-server-key header) */
  serverKey?: string;
  /** Request timeout in milliseconds */
  timeoutMs: number;
};

const DEFAULT_CONTEXT_SERVICE_URL = "http://localhost:6100";
const DEFAULT_TIMEOUT_MS = 120_000; // 2 minutes - ontology generation can be slow

/**
 * Resolve Context-Service configuration from plugin config and env vars.
 */
export function resolveContextServiceConfig(
  pluginConfig?: Record<string, unknown>,
): ContextServiceConfig {
  const pc = pluginConfig as Partial<ContextServiceConfig> | undefined;

  const url = pc?.url ?? process.env.CONTEXT_SERVICE_URL ?? DEFAULT_CONTEXT_SERVICE_URL;

  return {
    enabled:
      pc?.enabled ?? (!!process.env.CONTEXT_SERVICE_URL || url === DEFAULT_CONTEXT_SERVICE_URL),
    url,
    serverKey: pc?.serverKey ?? process.env.CONTEXT_SERVICE_SERVER_KEY,
    timeoutMs: pc?.timeoutMs ?? DEFAULT_TIMEOUT_MS,
  };
}

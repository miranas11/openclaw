/**
 * Configuration for the Data-Service connector tools.
 */

export type DataServiceConfig = {
  /** Enable/disable the Data-Service connector tools */
  enabled: boolean;
  /** Base URL for the Data-Service API */
  url: string;
  /** Server key for system calls (x-server-key header) */
  serverKey?: string;
  /** Request timeout in milliseconds */
  timeoutMs: number;
};

const DEFAULT_DATA_SERVICE_URL = "http://localhost:4000";
const DEFAULT_TIMEOUT_MS = 30_000;

/**
 * Resolve Data-Service configuration from plugin config and env vars.
 */
export function resolveDataServiceConfig(
  pluginConfig?: Record<string, unknown>,
): DataServiceConfig {
  const pc = pluginConfig as Partial<DataServiceConfig> | undefined;

  const url = pc?.url ?? process.env.DATA_SERVICE_URL ?? DEFAULT_DATA_SERVICE_URL;

  return {
    enabled: pc?.enabled ?? (!!process.env.DATA_SERVICE_URL || url === DEFAULT_DATA_SERVICE_URL),
    url,
    serverKey: pc?.serverKey ?? process.env.DATA_SERVICE_SERVER_KEY,
    timeoutMs: pc?.timeoutMs ?? DEFAULT_TIMEOUT_MS,
  };
}

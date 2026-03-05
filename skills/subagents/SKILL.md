---
name: subagents
description: Complete guide for creating, spawning, and managing subagents in OpenClaw. Covers configuration, spawn flows, plugin hooks, lifecycle management, and best practices for orchestrating background agent work.
user-invocable: false
metadata: { "openclaw": { "emoji": "🎭", "always": true } }
---

# Subagents Architecture Guide

Subagents are isolated background agent runs spawned from an existing agent run. They execute in their own session (`agent:<agentId>:subagent:<uuid>`) and announce results back to the requester when finished.

## When to Use Subagents

Use subagents when you need to:

- Parallelize research or long-running tasks without blocking the main run
- Isolate risky operations with separate session/sandbox boundaries
- Implement orchestrator patterns (main agent coordinates worker subagents)
- Keep separate context windows for different task domains

Do NOT use subagents for:

- Simple one-liner fixes (just edit directly)
- Reading code (use read tool)
- Thread-bound ACP harness requests (use `sessions_spawn` with `runtime: "acp"`)

## Agent Configuration

### AgentConfig Type

Each agent is defined in `agents.list[]` with these properties:

```json5
{
  id: "research", // Unique identifier (a-z0-9, hyphens, underscores)
  default: false, // Mark as default agent
  name: "Research Agent", // Display name
  workspace: "~/projects", // Working directory
  agentDir: "~/.openclaw/agents/research/agent", // State directory
  model: "anthropic/claude-sonnet-4-6", // Model selection
  skills: ["oracle", "github"], // Skill allowlist (omit = all)
  subagents: {
    allowAgents: ["*"], // Agents this agent can spawn ("*" = any)
    model: "anthropic/claude-haiku-3-5", // Model for spawned subagents
  },
  sandbox: {
    mode: "all", // Sandbox mode for this agent
    scope: "agent", // Container scope
  },
  tools: {
    allow: ["read", "edit", "exec"],
    deny: ["browser"],
  },
}
```

### AgentDefaultsConfig.subagents

Global subagent defaults in `agents.defaults.subagents`:

```json5
{
  agents: {
    defaults: {
      model: "anthropic/claude-sonnet-4-6",
      workspace: "~/projects",
      subagents: {
        maxConcurrent: 8, // Global concurrency cap (lane: "subagent")
        maxSpawnDepth: 2, // Max nesting depth (1-5, default: 1)
        maxChildrenPerAgent: 5, // Max active children per session
        archiveAfterMinutes: 60, // Auto-archive completed sessions
        model: "anthropic/claude-haiku-3-5", // Default model for subagents
        thinking: "low", // Default thinking level
        runTimeoutSeconds: 300, // Default timeout (0 = no timeout)
        announceTimeoutMs: 60000, // Announce delivery timeout
      },
    },
  },
}
```

## Spawning Subagents

### Using sessions_spawn Tool

The `sessions_spawn` tool is the primary interface for spawning subagents:

```json
{
  "task": "Research the latest React 19 features and summarize",
  "label": "react-research",
  "agentId": "research",
  "model": "anthropic/claude-sonnet-4-6",
  "thinking": "medium",
  "runTimeoutSeconds": 600,
  "thread": false,
  "mode": "run",
  "cleanup": "keep",
  "sandbox": "inherit"
}
```

### SpawnSubagentParams

| Parameter           | Type                   | Default        | Description                          |
| ------------------- | ---------------------- | -------------- | ------------------------------------ |
| `task`              | string                 | required       | Task description for the subagent    |
| `label`             | string                 | optional       | Display label for tracking           |
| `agentId`           | string                 | requester's    | Target agent ID (must be allowed)    |
| `model`             | string                 | config default | Model override (provider/model)      |
| `thinking`          | string                 | config default | Thinking level (off/low/medium/high) |
| `runTimeoutSeconds` | number                 | config default | Execution timeout                    |
| `thread`            | boolean                | false          | Request channel thread binding       |
| `mode`              | "run" \| "session"     | "run"          | One-shot vs persistent               |
| `cleanup`           | "delete" \| "keep"     | "keep"         | Post-run cleanup strategy            |
| `sandbox`           | "inherit" \| "require" | "inherit"      | Sandbox mode                         |
| `attachments`       | array                  | optional       | Inline file attachments              |

### Session Key Patterns

Session keys follow this pattern based on depth:

| Depth | Session Key Pattern                          | Role                                       |
| ----- | -------------------------------------------- | ------------------------------------------ |
| 0     | `agent:<id>:main`                            | Main agent                                 |
| 1     | `agent:<id>:subagent:<uuid>`                 | Subagent (orchestrator if depth 2 allowed) |
| 2     | `agent:<id>:subagent:<uuid>:subagent:<uuid>` | Sub-subagent (leaf worker)                 |

### Depth Levels and Nesting

By default, subagents cannot spawn their own subagents (`maxSpawnDepth: 1`).

Enable nesting with `maxSpawnDepth: 2` for the **orchestrator pattern**:

```
Main Agent (depth 0)
  +-- Orchestrator Subagent (depth 1) <- can spawn children
        +-- Worker 1 (depth 2) <- leaf, cannot spawn
        +-- Worker 2 (depth 2)
        +-- Worker 3 (depth 2)
```

Tool policy by depth:

- **Depth 1 orchestrator** (when `maxSpawnDepth >= 2`): Gets `sessions_spawn`, `subagents`, `sessions_list`, `sessions_history`
- **Depth 1 leaf** (when `maxSpawnDepth == 1`): No session tools
- **Depth 2 worker**: No session tools, cannot spawn further children

## Architecture

### Core Components

```
+---------------------------------------------------------------------+
|                         OpenClaw Config                              |
|  agents.list[]: AgentConfig[]     agents.defaults: AgentDefaultsConfig|
+---------------------------------------------------------------------+
                                    |
                                    v
+---------------------------------------------------------------------+
|                         Agent Scope (agent-scope.ts)                 |
|  resolveAgentConfig() | resolveAgentWorkspaceDir() | listAgentIds() |
+---------------------------------------------------------------------+
                                    |
          +-------------------------+-------------------------+
          v                                                   v
+---------------------+                          +---------------------+
|   Agent Runner      |                          |  Subagent Registry  |
| (agent-runner.ts)   |<------ spawns ---------->| (subagent-registry) |
|                     |                          |                     |
| runReplyAgent()     |                          | registerSubagentRun |
| tool execution      |                          | completeSubagentRun |
+---------------------+                          | listSubagentRuns    |
          |                                      +---------------------+
          |                                                |
          v                                                v
+---------------------+                          +---------------------+
|   Agent Tools       |                          |  Announce Flow      |
| sessions_spawn      |                          | (subagent-announce) |
| subagents (steer)   |                          |                     |
| sessions_send       |                          | runSubagentAnnounce |
+---------------------+                          | deliveryToRequester |
          |                                      +---------------------+
          |                                                |
          v                                                v
+---------------------+                          +---------------------+
|   Gateway RPC       |                          |   Plugin Hooks      |
| callGateway("agent")|                          | subagent_spawning   |
| callGateway("send") |                          | subagent_ended      |
+---------------------+                          | delivery_target     |
                                                 +---------------------+
```

### Spawn Flow

1. Main agent calls `sessions_spawn` tool
2. `spawnSubagentDirect()` validates permissions and limits
3. Child session created with key `agent:<id>:subagent:<uuid>`
4. Session patched with spawn depth, model, thinking level
5. `registerSubagentRun()` adds to registry for tracking
6. `callGateway("agent", {...})` starts the subagent run
7. Plugin hooks fire (`subagent_spawning`, `subagent_spawned`)

### Announcement Flow (Push-Based)

Results flow back via **push-based announcements** (no polling):

1. Subagent completes run -> `completeSubagentRun()` triggered
2. `runSubagentAnnounceFlow()` reads latest output
3. Announcement formatted with status, result, stats
4. Delivery attempted:
   - If requester active: `queueEmbeddedPiMessage()` (steer)
   - If requester idle: `callGateway("agent", {internalEvents})` (direct)
5. Cleanup executed based on `cleanup` setting
6. Plugin hooks fire (`subagent_ended`)

## Plugin Integration

### Available Hooks

Plugins can integrate with the subagent lifecycle via these hooks:

| Hook                       | Type      | Purpose                                        |
| -------------------------- | --------- | ---------------------------------------------- |
| `subagent_spawning`        | modifying | Validate/prepare spawn, create thread bindings |
| `subagent_spawned`         | void      | Post-spawn notification                        |
| `subagent_ended`           | void      | Cleanup thread bindings, resources             |
| `subagent_delivery_target` | modifying | Route completion announcements                 |

### Hook Handler Types

```typescript
// subagent_spawning - validate and prepare spawn
type SubagentSpawningHandler = (
  event: {
    childSessionKey: string;
    agentId: string;
    label?: string;
    mode: "run" | "session";
    requester?: {
      channel?: string;
      accountId?: string;
      to?: string;
      threadId?: string | number;
    };
    threadRequested: boolean;
  },
  ctx: {
    runId?: string;
    childSessionKey?: string;
    requesterSessionKey?: string;
  },
) => Promise<{ status: "ok"; threadBindingReady?: boolean } | { status: "error"; error: string }>;

// subagent_ended - cleanup after run completes
type SubagentEndedHandler = (
  event: {
    targetSessionKey: string;
    targetKind: "subagent" | "acp";
    reason: string;
    sendFarewell?: boolean;
    accountId?: string;
    runId?: string;
    outcome?: "ok" | "error" | "timeout" | "killed" | "reset" | "deleted";
    error?: string;
  },
  ctx: {
    runId?: string;
    childSessionKey?: string;
    requesterSessionKey?: string;
  },
) => Promise<void>;

// subagent_delivery_target - route completion announcements
type SubagentDeliveryTargetHandler = (
  event: {
    childSessionKey: string;
    requesterSessionKey: string;
    requesterOrigin?: {
      channel?: string;
      accountId?: string;
      to?: string;
      threadId?: string | number;
    };
    childRunId?: string;
    spawnMode?: "run" | "session";
    expectsCompletionMessage: boolean;
  },
  ctx: {
    runId?: string;
    childSessionKey?: string;
    requesterSessionKey?: string;
  },
) => Promise<{
  origin?: {
    channel?: string;
    accountId?: string;
    to?: string;
    threadId?: string | number;
  };
}>;
```

### Example: Discord Thread Binding Plugin

```typescript
import type { OpenClawPluginApi } from "openclaw/plugin-sdk/discord";

export function registerDiscordSubagentHooks(api: OpenClawPluginApi) {
  // Handle thread creation on spawn
  api.on("subagent_spawning", async (event) => {
    if (!event.threadRequested) return;
    if (event.requester?.channel !== "discord") return;

    try {
      const binding = await autoBindSpawnedDiscordSubagent({
        accountId: event.requester?.accountId,
        childSessionKey: event.childSessionKey,
        agentId: event.agentId,
        label: event.label,
      });

      if (!binding) {
        return { status: "error", error: "Unable to create Discord thread" };
      }
      return { status: "ok", threadBindingReady: true };
    } catch (err) {
      return { status: "error", error: `Thread bind failed: ${err.message}` };
    }
  });

  // Cleanup thread binding on end
  api.on("subagent_ended", (event) => {
    unbindThreadBindingsBySessionKey({
      targetSessionKey: event.targetSessionKey,
      accountId: event.accountId,
      reason: event.reason,
    });
  });

  // Route announcements to bound thread
  api.on("subagent_delivery_target", (event) => {
    if (!event.expectsCompletionMessage) return;
    if (event.requesterOrigin?.channel !== "discord") return;

    const bindings = listThreadBindingsBySessionKey({
      targetSessionKey: event.childSessionKey,
    });

    if (bindings.length === 0) return;
    const binding = bindings[0];

    return {
      origin: {
        channel: "discord",
        accountId: binding.accountId,
        to: `channel:${binding.threadId}`,
        threadId: binding.threadId,
      },
    };
  });
}
```

## Registry and Lifecycle

### SubagentRunRecord Structure

The registry tracks each subagent run with this record:

```typescript
type SubagentRunRecord = {
  runId: string; // Unique run identifier
  childSessionKey: string; // Session key of spawned agent
  requesterSessionKey: string; // Parent agent's session key
  requesterOrigin?: DeliveryContext; // Delivery target for announcements
  requesterDisplayKey: string; // Display-friendly session key
  task: string; // Task description
  label?: string; // Display label
  model?: string; // Model used
  cleanup: "delete" | "keep"; // Post-run cleanup strategy
  spawnMode?: "run" | "session"; // One-shot vs persistent
  expectsCompletionMessage?: boolean; // Whether to send completion announcement
  runTimeoutSeconds?: number; // Execution timeout

  // Lifecycle timestamps
  createdAt?: number;
  startedAt?: number;
  endedAt?: number;
  archiveAtMs?: number;
  cleanupCompletedAt?: number;

  // Outcome tracking
  outcome?: { status: "ok" } | { status: "error"; error?: string } | { status: "timeout" };
  endedReason?: "complete" | "error" | "killed";

  // Attachments
  attachmentsDir?: string;
  attachmentsRootDir?: string;
  retainAttachmentsOnKeep?: boolean;
};
```

### Lifecycle States

1. **Registered** - `registerSubagentRun()` adds to registry
2. **Running** - Active agent execution
3. **Ended** - `completeSubagentRun()` with outcome (ok/error/timeout)
4. **Announcing** - Announce flow delivering results to requester
5. **Cleanup** - Session deletion or archival based on `cleanup` setting
6. **Archived** - Swept after `archiveAfterMinutes` (default: 60)

### Registry Functions

| Function                         | Purpose                               |
| -------------------------------- | ------------------------------------- |
| `registerSubagentRun()`          | Track new subagent in registry        |
| `completeSubagentRun()`          | Mark run as ended with outcome        |
| `markSubagentRunTerminated()`    | Force-kill a running subagent         |
| `listSubagentRunsForRequester()` | List children of a session            |
| `countActiveRunsForSession()`    | Check concurrency for spawn limits    |
| `releaseSubagentRun()`           | Manual cleanup (remove from registry) |

## Best Practices

### Model Selection Strategy

Optimize costs by using different models for different roles:

```json5
{
  agents: {
    defaults: {
      model: "anthropic/claude-opus-4", // Main agent: high quality
      subagents: {
        model: "anthropic/claude-haiku-3-5", // Subagents: fast and cheap
      },
    },
    list: [
      {
        id: "research",
        model: "anthropic/claude-sonnet-4-6", // Research: balanced
        subagents: {
          model: "anthropic/claude-haiku-3-5",
        },
      },
    ],
  },
}
```

### Concurrency Tuning

Balance parallelism with resource constraints:

```json5
{
  agents: {
    defaults: {
      subagents: {
        maxConcurrent: 8, // Global cap (all subagent runs)
        maxChildrenPerAgent: 5, // Per-session cap (fan-out control)
        maxSpawnDepth: 2, // Nesting depth (orchestrator pattern)
      },
    },
  },
}
```

### Sandbox Inheritance Patterns

Sandboxed sessions cannot spawn unsandboxed children:

```json5
// Safe: sandboxed parent spawns sandboxed child
{
  id: "untrusted",
  sandbox: { mode: "all" },
  subagents: { allowAgents: ["untrusted"] }, // Same sandboxed agent
}

// Error: sandboxed parent cannot spawn unsandboxed child
// sessions_spawn({
//   task: "...",
//   agentId: "unsandboxed-agent",  // Will be rejected
//   sandbox: "inherit"
// })

// Force sandboxed child
// sessions_spawn({
//   task: "...",
//   sandbox: "require"  // Rejects if target is not sandboxed
// })
```

### Error Handling and Timeout Strategies

```json5
{
  agents: {
    defaults: {
      subagents: {
        runTimeoutSeconds: 300, // 5 min default timeout
        announceTimeoutMs: 60000, // 1 min announce delivery timeout
      },
    },
  },
}
```

Handle outcomes in your orchestrator:

- `status: "ok"` - Task completed successfully
- `status: "error"` - Task failed (check `error` field)
- `status: "timeout"` - Task exceeded `runTimeoutSeconds`

### Thread Binding Patterns

For persistent sessions bound to chat threads:

```json
{
  "task": "Monitor and respond to questions",
  "thread": true,
  "mode": "session",
  "cleanup": "keep"
}
```

Requirements:

- `thread: true` requests channel thread binding
- `mode: "session"` required for persistent sessions
- Channel must support thread bindings (Discord currently)
- Plugin must implement `subagent_spawning` hook

## Key Source Files

| File                                       | Purpose                                    |
| ------------------------------------------ | ------------------------------------------ |
| `src/config/types.agents.ts`               | AgentConfig type definition                |
| `src/config/types.agent-defaults.ts`       | AgentDefaultsConfig with subagent settings |
| `src/agents/agent-scope.ts`                | Agent config resolution                    |
| `src/agents/subagent-spawn.ts`             | Spawn logic and validation                 |
| `src/agents/subagent-registry.ts`          | Run tracking and lifecycle                 |
| `src/agents/subagent-announce.ts`          | Completion announcement flow               |
| `src/agents/tools/sessions-spawn-tool.ts`  | sessions_spawn tool                        |
| `src/plugins/hooks.ts`                     | Plugin hook runner                         |
| `src/plugins/types.ts`                     | Hook type definitions                      |
| `extensions/discord/src/subagent-hooks.ts` | Discord thread binding example             |

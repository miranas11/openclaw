/**
 * TypeBox schemas for Context-Service tool parameters.
 */

import { Type } from "@sinclair/typebox";

export const RegenerateOntologySchema = Type.Object({
  project_id: Type.String({
    description: "The project ID.",
  }),
  connector_id: Type.String({
    description:
      "The connector ID (use connector_lookup to get this from org_id/user_id/category).",
  }),
});

export const PollWorkflowSchema = Type.Object({
  workflow_id: Type.String({
    description: "The workflow ID returned from connector_regenerate_ontology.",
  }),
  poll_interval_seconds: Type.Optional(
    Type.Number({
      description: "How often to poll for status (default: 5 seconds).",
      minimum: 1,
      maximum: 60,
    }),
  ),
  max_wait_seconds: Type.Optional(
    Type.Number({
      description: "Maximum time to wait for completion (default: 300 seconds / 5 minutes).",
      minimum: 10,
      maximum: 600,
    }),
  ),
});

export const StartIngestionSchema = Type.Object({
  project_id: Type.String({
    description: "The project ID.",
  }),
  connector_id: Type.String({
    description: "The connector ID.",
  }),
});

// --- Intelligence / Insights schemas ---

export const IntelligenceGenerateSchema = Type.Object({
  user_id: Type.String({
    description: "The user ID who owns the project.",
  }),
  project_id: Type.String({
    description: "The project ID to generate intelligence for.",
  }),
  organization_id: Type.Optional(
    Type.String({
      description: "The organization ID (optional).",
    }),
  ),
});

export const IntelligencePollStatusSchema = Type.Object({
  workflow_id: Type.String({
    description: "The workflow ID returned from intelligence_generate.",
  }),
  poll_interval_seconds: Type.Optional(
    Type.Number({
      description: "How often to poll for status (default: 5 seconds).",
      minimum: 1,
      maximum: 60,
    }),
  ),
  max_wait_seconds: Type.Optional(
    Type.Number({
      description: "Maximum time to wait for completion (default: 300 seconds / 5 minutes).",
      minimum: 10,
      maximum: 900,
    }),
  ),
});

export const IntelligenceGetInsightsSchema = Type.Object({
  project_id: Type.String({
    description: "The project ID to fetch insights for.",
  }),
});

export const IntelligenceGetActionableSchema = Type.Object({
  project_id: Type.String({
    description: "The project ID to fetch actionable intelligence for.",
  }),
});

export const IntelligenceQuerySchema = Type.Object({
  project_id: Type.String({
    description: "The project ID to query against.",
  }),
  query: Type.String({
    description:
      "Natural language query to ask about the knowledge graph (e.g., 'Who are the most active people?', 'What tasks are pending?').",
  }),
  limit: Type.Optional(
    Type.Number({
      description: "Maximum number of results to return (default: 50).",
      minimum: 1,
      maximum: 200,
    }),
  ),
});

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

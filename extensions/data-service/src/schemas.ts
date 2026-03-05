/**
 * TypeBox schemas for Data-Service connector tool parameters.
 */

import { Type } from "@sinclair/typebox";

export const ConnectorListSchema = Type.Object({
  category: Type.Optional(
    Type.String({
      description:
        "Optional search query or category filter (e.g., 'slack', 'crm', 'communication').",
    }),
  ),
});

export const ConnectorActionsSchema = Type.Object({
  connector: Type.String({
    description:
      "The connector category type to get available actions for (e.g., 'slack', 'hubspot').",
  }),
});

export const ConnectorSchemaSchema = Type.Object({
  connector: Type.String({
    description: "The connector category type (e.g., 'slack', 'hubspot').",
  }),
  action: Type.String({
    description: "The action name to get schema for (e.g., 'send_message', 'list_channels').",
  }),
});

export const ConnectorLookupSchema = Type.Object({
  connector: Type.String({
    description: "The connector category type to look up (e.g., 'slack', 'hubspot').",
  }),
  org_id: Type.String({
    description: "The organization ID.",
  }),
  user_id: Type.String({
    description: "The user ID.",
  }),
  project_id: Type.Optional(
    Type.String({
      description: "Optional project ID for project-scoped lookup.",
    }),
  ),
});

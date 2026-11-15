-- Rename Organization to Workspace.
-- Existing workspaceId columns, foreign keys and indexes are preserved.

ALTER TABLE "Organization" RENAME TO "Workspace";

-- Rename the primary key constraint.
ALTER TABLE "Workspace"
RENAME CONSTRAINT "Organization_pkey" TO "Workspace_pkey";

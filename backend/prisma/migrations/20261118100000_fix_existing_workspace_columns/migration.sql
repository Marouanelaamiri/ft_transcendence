BEGIN;

DO $$
DECLARE
  target_table TEXT;
BEGIN
  FOREACH target_table IN ARRAY ARRAY[
    'Membership', 'Document', 'Invitation', 'Activity', 'Message'
  ]
  LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = target_table
        AND column_name = 'orgId'
    ) THEN
      EXECUTE format(
        'ALTER TABLE public.%I RENAME COLUMN "orgId" TO "workspaceId"',
        target_table
      );
    END IF;
  END LOOP;
END $$;

COMMIT;
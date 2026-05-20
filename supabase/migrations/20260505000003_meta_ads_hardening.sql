-- ============================================================
-- BFY-SEC-004: Meta Ads Infrastructure Hardening
-- Enforcing NOT NULL constraints on client_id for security integrity
-- PREREQUISITE: Ensure all rows have client_id populated.
-- ============================================================

BEGIN;

-- 1. CLIENT_META_CONNECTIONS
DO $$
DECLARE
  null_count INTEGER;
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'client_meta_connections' AND column_name = 'client_id') THEN
    SELECT COUNT(*) INTO null_count
    FROM public.client_meta_connections
    WHERE client_id IS NULL;

    IF null_count > 0 THEN
      RAISE EXCEPTION 'client_meta_connections: % rows still have client_id = NULL. Investigate orphaned tokens.', null_count;
    END IF;

    ALTER TABLE public.client_meta_connections
      ALTER COLUMN client_id SET NOT NULL;
  END IF;
END $$;

-- 2. SOCIAL_META_TOKENS
-- (Already NOT NULL in creation, but validating just in case)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'social_meta_tokens' AND column_name = 'client_id') THEN
    ALTER TABLE public.social_meta_tokens
      ALTER COLUMN client_id SET NOT NULL;
  END IF;
END $$;

COMMIT;

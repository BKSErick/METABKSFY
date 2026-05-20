-- Add the missing scheduled_for column to the social_posts table
-- This allows scheduling posts for future publication
ALTER TABLE public.social_posts
ADD COLUMN IF NOT EXISTS scheduled_for TIMESTAMPTZ;

-- Refresh the schema cache
NOTIFY pgrst, 'reload schema';

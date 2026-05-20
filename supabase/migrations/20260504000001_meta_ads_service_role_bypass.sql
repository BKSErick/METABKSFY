-- Migration: BFY-ARCH-003 — Add service_role bypass to all meta-ads tables
-- Edge functions use service_role and were blocked by existing RLS policies.

CREATE POLICY "service_role_social_client_profiles" ON social_client_profiles
  FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "service_role_social_posts" ON social_posts
  FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "service_role_social_post_variations" ON social_post_variations
  FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "service_role_social_post_metrics" ON social_post_metrics
  FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "service_role_social_schedule_jobs" ON social_schedule_jobs
  FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "service_role_social_client_time_scores" ON social_client_time_scores
  FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "service_role_social_meta_tokens" ON social_meta_tokens
  FOR ALL USING (auth.role() = 'service_role');
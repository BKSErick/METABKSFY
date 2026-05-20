-- =============================================
-- META TOKEN REFRESH LOGS — Histórico de renovações
-- AC3 da META-STORY-005: registrar cada tentativa de refresh
-- Rodar no Supabase SQL Editor do projeto meta-ads
-- =============================================

CREATE TABLE IF NOT EXISTS meta_token_refresh_logs (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  ran_at        TIMESTAMPTZ DEFAULT NOW(),
  client_id     UUID REFERENCES clients(id) ON DELETE SET NULL,
  status        TEXT NOT NULL CHECK (status IN ('refreshed', 'expired', 'error', 'system_check')),
  old_expiry    TIMESTAMPTZ,
  new_expiry    TIMESTAMPTZ,
  reason        TEXT,           -- mensagem de erro quando status != 'refreshed'
  is_system     BOOLEAN DEFAULT FALSE  -- TRUE = verificação do System User Token
);

CREATE INDEX IF NOT EXISTS idx_meta_token_logs_client ON meta_token_refresh_logs(client_id);
CREATE INDEX IF NOT EXISTS idx_meta_token_logs_ran_at ON meta_token_refresh_logs(ran_at DESC);
CREATE INDEX IF NOT EXISTS idx_meta_token_logs_status ON meta_token_refresh_logs(status);

-- Apenas service_role pode escrever; admins podem ler
ALTER TABLE meta_token_refresh_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY meta_token_logs_read_admin ON meta_token_refresh_logs
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

-- Service role bypass para escrita via Edge Function
CREATE POLICY meta_token_logs_insert_service ON meta_token_refresh_logs
  FOR INSERT WITH CHECK (auth.role() = 'service_role');

-- View helpers: últimas renovações
CREATE OR REPLACE VIEW v_meta_token_refresh_summary AS
SELECT
  c.name             AS client_name,
  l.status,
  l.old_expiry,
  l.new_expiry,
  l.reason,
  l.ran_at
FROM meta_token_refresh_logs l
LEFT JOIN clients c ON c.id = l.client_id
ORDER BY l.ran_at DESC;

-- Cron: meta-token-refresh — executa diariamente às 04:00 BRT (07:00 UTC)
-- Renova tokens Meta com ≤10 dias para expirar em client_meta_connections
-- Valida o System User Token global em business_managers
-- Rodar no Supabase SQL Editor do projeto meta-ads

SELECT cron.schedule(
  'meta-token-refresh-daily',
  '0 7 * * *',
  $$
  SELECT net.http_post(
    url    := current_setting('app.supabase_url') || '/functions/v1/meta-token-refresh',
    headers := jsonb_build_object(
      'Content-Type',  'application/json',
      'Authorization', 'Bearer ' || current_setting('app.service_role_key')
    ),
    body   := '{}'::jsonb
  );
  $$
);

-- Verificar se foi criado:
-- SELECT * FROM cron.job WHERE jobname = 'meta-token-refresh-daily';

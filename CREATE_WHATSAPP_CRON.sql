-- =================================================================================
-- ATIVAÇÃO DOS CRONJOBS - MOTOR DO WHATSAPP
-- Rode este script no formato "Run" dentro do SQL Editor do seu painel Supabase.
-- =================================================================================

-- 1. Ativa a extensão de cronjobs e chamadas HTTP de rede no banco
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- 2. CRONJOB DO "ORQUESTRADOR / AGENDADOR" (RODA A CADA HORA CHEIA - EX: 08:00, 09:00...)
-- Este robô varre a tabela de clientes e joga quem precisa de relatório na Fila de Processamento.
SELECT cron.schedule(
  'invoke-whatsapp-cron',
  '0 * * * *',
  $$
    SELECT net.http_post(
      url:='https://whcfgflswdanptxsvfes.supabase.co/functions/v1/whatsapp-reports-cron',
      headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndoY2ZnZmxzd2RhbnB0eHN2ZmVzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE1MDA3MTgsImV4cCI6MjA4NzA3NjcxOH0.cvOq318HShJa3sqj3tPPkDO07lzr2xDJYFGX4PkA20k"}'::jsonb
    );
  $$
);

-- 3. CRONJOB DO "WORKER / ENTREGADOR" (RODA A CADA 1 MINUTO)
-- Este robô puxa tarefas da Fila e de fato se conecta com a Evolution API e Whatsapp, cravando LOGs.
SELECT cron.schedule(
  'invoke-whatsapp-worker',
  '* * * * *',
  $$
    SELECT net.http_post(
      url:='https://whcfgflswdanptxsvfes.supabase.co/functions/v1/whatsapp-reports-worker',
      headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndoY2ZnZmxzd2RhbnB0eHN2ZmVzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE1MDA3MTgsImV4cCI6MjA4NzA3NjcxOH0.cvOq318HShJa3sqj3tPPkDO07lzr2xDJYFGX4PkA20k"}'::jsonb
    );
  $$
);

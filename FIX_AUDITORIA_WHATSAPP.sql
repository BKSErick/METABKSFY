-- ==============================================================================
-- FIX AUDITORIA COMPLETA - Motor de WhatsApp
-- Rode este script no SQL Editor do Supabase (Dashboard > SQL Editor > New Query)
-- Projeto: whcfgflswdanptxsvfes (Meta)
-- ==============================================================================

-- =============================
-- FIX 1: Inserir preferência de notificação para Robson Nobre
-- (SEM ISSO, nenhum relatório será enviado automaticamente)
-- =============================
INSERT INTO public.client_notification_prefs (client_id, whatsapp_number, is_active, send_time, report_frequency)
VALUES ('ed478f61-1e86-4da2-bf01-02adf71f934e', '5511996515814', true, '10:00', 'daily')
ON CONFLICT (client_id) DO UPDATE SET 
  whatsapp_number = EXCLUDED.whatsapp_number,
  is_active = true,
  send_time = '10:00',
  report_frequency = 'daily';

-- =============================
-- FIX 2: Sincronizar ad_accounts com as contas reais da Meta API
-- (Estas são as contas que o Token consegue acessar)
-- =============================
INSERT INTO public.ad_accounts (meta_id, name, client_id, status, spend, leads) VALUES
  ('act_852880683619485', 'Backstage Conference', NULL, 'active', 0, 0),
  ('act_24993339763623525', 'BCK Grow', NULL, 'active', 0, 0),
  ('act_1908593626738247', 'Espaço Constru', NULL, 'active', 0, 0),
  ('act_411851407962178', 'GT House', NULL, 'active', 0, 0),
  ('act_25382192818143671', 'Via BR Cenografia 002', NULL, 'active', 0, 0)
ON CONFLICT (meta_id) DO UPDATE SET
  name = EXCLUDED.name,
  status = 'active';

-- =============================
-- FIX 3: Vincular a conta principal "BCK Grow" ao Robson
-- (Para que o fluxo de DB funcione sem o fallback da Meta API)
-- =============================
UPDATE public.ad_accounts 
SET client_id = (
  SELECT client_id FROM public.profiles 
  WHERE id = 'ed478f61-1e86-4da2-bf01-02adf71f934e'
)
WHERE meta_id = 'act_24993339763623525';

-- NOTA: Se o profile do Robson não tem client_id (admin sem cliente vinculado),
-- precisamos primeiro criar o client e vincular.
-- Vamos garantir que exista um client para o Robson:
INSERT INTO public.clients (id, name, email)
VALUES (
  'ed478f61-1e86-4da2-bf01-02adf71f934e', -- Usando o mesmo UUID do profile para facilitar
  'Robson Nobre',
  'robson@backstagefy.com'
)
ON CONFLICT (id) DO NOTHING;

-- Agora vincula o profile ao client
UPDATE public.profiles 
SET client_id = 'ed478f61-1e86-4da2-bf01-02adf71f934e'
WHERE id = 'ed478f61-1e86-4da2-bf01-02adf71f934e' AND client_id IS NULL;

-- E vincula a ad_account ao client
UPDATE public.ad_accounts 
SET client_id = 'ed478f61-1e86-4da2-bf01-02adf71f934e'
WHERE meta_id = 'act_24993339763623525';

-- =============================
-- FIX 4: Expandir CHECK constraint da coluna 'type' na notification_queue
-- (Para aceitar tipos de teste sem quebrar)
-- =============================
ALTER TABLE public.notification_queue DROP CONSTRAINT IF EXISTS notification_queue_type_check;
ALTER TABLE public.notification_queue ADD CONSTRAINT notification_queue_type_check 
  CHECK (type IN ('daily_report', 'weekly_report', 'performance_alert', 'daily_report_test', 'real_performance_report', 'manual_report'));

-- =============================
-- VERIFICAÇÃO: Confirma que tudo foi aplicado
-- =============================
SELECT 'PREFS' as tabela, count(*) as total FROM public.client_notification_prefs WHERE is_active = true
UNION ALL
SELECT 'AD_ACCOUNTS', count(*) FROM public.ad_accounts WHERE status = 'active'
UNION ALL
SELECT 'CLIENTS', count(*) FROM public.clients;

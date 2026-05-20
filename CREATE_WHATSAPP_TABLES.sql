-- ==============================================================================
-- STRUTURA BASE: MOTOR DE NOTIFICAÇÕES WHATSAPP (EVOLUTION API)
-- ==============================================================================

-- 1. Tabela de Preferências do Cliente
CREATE TABLE IF NOT EXISTS public.client_notification_prefs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    whatsapp_number TEXT, -- Validated E.164 Ex: 5511999999999
    is_active BOOLEAN DEFAULT true,
    report_frequency TEXT CHECK (report_frequency IN ('daily', 'weekly', 'ondemand')) DEFAULT 'daily',
    send_time TIME NOT NULL DEFAULT '08:00', -- Local Time in America/Sao_Paulo (GMT-3)
    weekly_day SMALLINT CHECK (weekly_day BETWEEN 1 AND 7), -- 1=Monday, 7=Sunday
    alerts_enabled BOOLEAN DEFAULT true,
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(client_id) -- One preference profile per client
);

-- Habilitar RLS
ALTER TABLE public.client_notification_prefs ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS para Preferences
-- Cliente pode ver e editar as próprias configs
CREATE POLICY "Clients can view their own preferences"
ON public.client_notification_prefs FOR SELECT
TO authenticated USING (auth.uid() = client_id);

CREATE POLICY "Clients can insert their own preferences"
ON public.client_notification_prefs FOR INSERT
TO authenticated WITH CHECK (auth.uid() = client_id);

CREATE POLICY "Clients can update their own preferences"
ON public.client_notification_prefs FOR UPDATE
TO authenticated USING (auth.uid() = client_id);

-- Admins podem ver todas
CREATE POLICY "Admins can view all preferences"
ON public.client_notification_prefs FOR SELECT
TO authenticated USING (
    public.is_admin()
);

CREATE POLICY "Admins can modify all preferences"
ON public.client_notification_prefs FOR ALL
TO authenticated USING (
    public.is_admin()
);


-- ==============================================================================
-- 2. Tabela Fila de Processamento (Queue)
CREATE TABLE IF NOT EXISTS public.notification_queue (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    type TEXT CHECK (type IN ('daily_report', 'weekly_report', 'performance_alert')),
    payload JSONB DEFAULT '{}'::jsonb,
    status TEXT CHECK (status IN ('pending', 'processing', 'completed', 'failed')) DEFAULT 'pending',
    scheduled_for TIMESTAMPTZ NOT NULL, -- UTC Time of execution
    attempts SMALLINT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    -- Restrição de Duplicidade: Impede 2 envios do mesmo typo no mesmo dia pro mesmo cliente
    CONSTRAINT unique_daily_notification UNIQUE (client_id, type, scheduled_for)
);

-- Indice para acelerar buscas de CRON
CREATE INDEX idx_notification_queue_status_time ON public.notification_queue (status, scheduled_for);

ALTER TABLE public.notification_queue ENABLE ROW LEVEL SECURITY;

-- Cliente pode apenas LER seu próprio histórico na fila
CREATE POLICY "Clients can view their own queue"
ON public.notification_queue FOR SELECT
TO authenticated USING (auth.uid() = client_id);

-- Admins e Workers (Service Role) tem acesso total
CREATE POLICY "Admins can manage queue"
ON public.notification_queue FOR ALL
TO authenticated USING (
    public.is_admin()
);

-- ==============================================================================
-- 3. Tabela Histórico de Disparos API (Logs)
CREATE TABLE IF NOT EXISTS public.notification_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    queue_id UUID REFERENCES public.notification_queue(id) ON DELETE SET NULL,
    whatsapp_number TEXT NOT NULL,
    evolution_message_id TEXT, -- ID retornado pelo webhook/api
    status TEXT CHECK (status IN ('success', 'error')),
    error_details TEXT,
    sent_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;

-- Clientes podem ver os logs atrelados aos relatórios da Fila deles
CREATE POLICY "Clients can view logs attached to their queue items"
ON public.notification_logs FOR SELECT
TO authenticated USING (
    EXISTS (SELECT 1 FROM public.notification_queue q WHERE q.id = notification_logs.queue_id AND q.client_id = auth.uid())
);

-- Admins tem acesso total
CREATE POLICY "Admins can view all logs"
ON public.notification_logs FOR SELECT
TO authenticated USING (
    public.is_admin()
);

-- ==============================================================================
-- Função Triger Atualizar Timestamp
CREATE OR REPLACE FUNCTION update_notification_prefs_timestamp()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = NOW();
   RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_client_notification_prefs_modtime
BEFORE UPDATE ON public.client_notification_prefs
FOR EACH ROW EXECUTE PROCEDURE update_notification_prefs_timestamp();

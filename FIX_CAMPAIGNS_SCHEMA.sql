-- SCRIPT DE AJUSTE DE SCHEMA - TABELA DE CAMPANHAS
-- Execute este script no SQL Editor do seu Supabase para permitir a sincronização.

-- 1. Adicionar coluna meta_id na tabela campaigns (se não existir)
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='campaigns' AND column_name='meta_id') THEN
        ALTER TABLE public.campaigns ADD COLUMN meta_id TEXT;
    END IF;
END $$;

-- 2. Adicionar constraint de unicidade para o meta_id
ALTER TABLE public.campaigns DROP CONSTRAINT IF EXISTS campaigns_meta_id_key;
ALTER TABLE public.campaigns ADD CONSTRAINT campaigns_meta_id_key UNIQUE (meta_id);

-- 3. Limpar campanhas duplicadas (opcional, mas recomendado se houver lixo)
-- DELETE FROM public.campaigns WHERE meta_id IS NULL;

-- REFRESH SCHEMA CACHE
COMMENT ON COLUMN public.campaigns.meta_id IS 'Identificador único da campanha na Meta API';

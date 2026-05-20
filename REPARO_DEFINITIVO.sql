-- SCRIPT DE REPARO DEFINITIVO - METAREPORTS
-- Este script garante que todas as tabelas, colunas e permissões existam corretamente.

-- 1. CRIAR TABELA DE CLIENTES (Se não existir)
CREATE TABLE IF NOT EXISTS public.clients (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. CRIAR TABELA DE PERFIS (Garante que a coluna agency_name já nasça aqui)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
    role TEXT CHECK (role IN ('admin', 'client')) NOT NULL DEFAULT 'client',
    client_id UUID REFERENCES public.clients(id),
    full_name TEXT,
    agency_name TEXT DEFAULT 'Alpha Digital',
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. GARANTIR QUE A COLUNA agency_name EXISTE (Caso a tabela já existisse sem ela)
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='agency_name') THEN
        ALTER TABLE public.profiles ADD COLUMN agency_name TEXT DEFAULT 'Alpha Digital';
    END IF;
END $$;

-- 4. HABILITAR RLS e CRIAR POLÍTICAS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public profiles are viewable by everyone." ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile." ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile." ON public.profiles;

CREATE POLICY "Public profiles are viewable by everyone." ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert their own profile." ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile." ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- 5. FUNÇÃO E GATILHO DE CRIAÇÃO AUTOMÁTICA
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  is_first_user BOOLEAN;
  linked_client_id UUID;
BEGIN
  SELECT count(*) = 0 INTO is_first_user FROM public.profiles;
  SELECT id INTO linked_client_id FROM public.clients WHERE email = NEW.email;

  INSERT INTO public.profiles (id, role, client_id, full_name, agency_name)
  VALUES (
    NEW.id, 
    CASE WHEN is_first_user THEN 'admin' ELSE 'client' END,
    linked_client_id,
    NEW.raw_user_meta_data->>'full_name',
    'Alpha Digital'
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    agency_name = COALESCE(profiles.agency_name, 'Alpha Digital');
    
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 6. FORÇAR CRIAÇÃO DO SEU PERFIL ATUAL (Garante que você saia do modo Bypass)
INSERT INTO public.profiles (id, role, full_name, agency_name)
SELECT id, 'admin', COALESCE(raw_user_meta_data->>'full_name', email), 'Alpha Digital'
FROM auth.users
ON CONFLICT (id) DO UPDATE SET 
    role = 'admin',
    agency_name = COALESCE(profiles.agency_name, 'Alpha Digital');

-- 7. FORÇAR REFRESH DO SCHEMA CACHE (Modificando um metadado simples)
COMMENT ON TABLE public.profiles IS 'Tabela de perfis do MetaReports';

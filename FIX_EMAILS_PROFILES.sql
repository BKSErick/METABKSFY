-- SCRIPT DE AJUSTE DE SCHEMA - SINCRONIZAÇÃO DE E-MAIL
-- Execute este script no SQL Editor do seu Supabase para corrigir o erro de e-mail nulo.

-- 1. Adicionar coluna email na tabela profiles (se não existir)
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='email') THEN
        ALTER TABLE public.profiles ADD COLUMN email TEXT;
    END IF;
END $$;

-- 2. Sincronizar e-mails existentes da tabela auth.users para public.profiles
UPDATE public.profiles
SET email = auth.users.email
FROM auth.users
WHERE public.profiles.id = auth.users.id;

-- 3. Atualizar a função do Gatilho (Trigger) para salvar o e-mail automaticamente em novos cadastros
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  is_first_user BOOLEAN;
  linked_client_id UUID;
BEGIN
  -- Verifica se é o primeiro usuário para torná-lo Admin
  SELECT count(*) = 0 INTO is_first_user FROM public.profiles;
  
  -- Tenta achar uma empresa já cadastrada com esse e-mail
  SELECT id INTO linked_client_id FROM public.clients WHERE email = NEW.email;

  INSERT INTO public.profiles (id, role, client_id, full_name, email, agency_name)
  VALUES (
    NEW.id, 
    CASE WHEN is_first_user THEN 'admin' ELSE 'client' END,
    linked_client_id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.email,
    'Alpha Digital'
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    agency_name = COALESCE(profiles.agency_name, 'Alpha Digital');
    
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- REFRESH SCHEMA CACHE
COMMENT ON COLUMN public.profiles.email IS 'E-mail sincronizado do auth.users para facilitar o vínculo';

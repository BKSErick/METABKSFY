-- SCRIPT DE CORREÇÃO DE PERMISSÕES (ROLES)
-- Rode este script no Editor SQL do Supabase para corrigir o erro ao mudar permissões.

-- 1. Primeiro, removemos a restrição antiga que pode estar bugada ou incorreta
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;

-- 2. Garantimos que não existam espaços em branco ou letras maiúsculas soltas nos dados atuais
UPDATE public.profiles SET role = 'client' WHERE role IS NULL OR role = '';
UPDATE public.profiles SET role = LOWER(TRIM(role));

-- 3. (Opcional) Se tiver algum role estranho, força para 'client'
UPDATE public.profiles SET role = 'client' WHERE role NOT IN ('admin', 'client');

-- 4. Recriamos a restrição aceitando apenas 'admin' e 'client'
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check CHECK (role IN ('admin', 'client'));

-- 5. Comentário para forçar atualização do schema cache
COMMENT ON TABLE public.profiles IS 'Tabela de perfis corrigida em 19/02/2026';

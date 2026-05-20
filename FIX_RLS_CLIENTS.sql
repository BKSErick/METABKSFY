-- SCRIPT DE CORREÇÃO DE RLS - TABELA CLIENTES
-- Execute este script no SQL Editor do seu Supabase para liberar o vínculo de clientes.

-- 1. Habilitar RLS na tabela clients (caso não esteja)
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;

-- 2. Limpar políticas antigas se houver
DROP POLICY IF EXISTS "Admins podem tudo em clients" ON public.clients;
DROP POLICY IF EXISTS "Clientes podem ver seus próprios dados" ON public.clients;

-- 3. Criar Política Master para Administradores
-- Permite que qualquer um com role 'admin' no profile gerencie a tabela clients
CREATE POLICY "Admins podem tudo em clients" ON public.clients
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
);

-- 4. Criar Política de Visualização para Clientes
-- Permite que o cliente veja apenas os dados da sua própria empresa vinculada
CREATE POLICY "Clientes podem ver seus próprios dados" ON public.clients
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
    AND profiles.client_id = clients.id
  )
);

-- REFRESH SCHEMA CACHE
COMMENT ON TABLE public.clients IS 'Tabela de clientes com RLS configurado para Admins';

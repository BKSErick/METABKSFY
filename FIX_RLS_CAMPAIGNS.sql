-- SCRIPT DE CORREÇÃO DE PERMISSÕES (RLS) - TABELA DE CAMPANHAS
-- O erro "new row violates row-level security policy" ocorre porque não há política de INSERT/UPDATE.

-- 1. Habilitar RLS (já deve estar habilitado, mas garante)
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;

-- 2. Remover políticas antigas restritivas (se houver)
DROP POLICY IF EXISTS "Allow public read access" ON public.campaigns;
DROP POLICY IF EXISTS "Enable read access for all users" ON public.campaigns;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON public.campaigns;
DROP POLICY IF EXISTS "Enable update for authenticated users only" ON public.campaigns;

-- 3. Criar Políticas Permissivas

-- Leitura: Pública (ou restrita, mas manteremos pública por enquanto para evitar quebra de leitura)
CREATE POLICY "Enable read access for all users" ON public.campaigns
FOR SELECT USING (true);

-- Gravação (Insert/Update): Permitir para usuários autenticados (Admin) e Service Role
-- Como o Supabase Client usa a chave ANON/SERVICE, precisamos garantir que o usuário logado possa gravar.
CREATE POLICY "Enable insert for authenticated users only" ON public.campaigns
FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Enable update for authenticated users only" ON public.campaigns
FOR UPDATE USING (auth.role() = 'authenticated');

-- Opcional: Permitir Delete também
CREATE POLICY "Enable delete for authenticated users only" ON public.campaigns
FOR DELETE USING (auth.role() = 'authenticated');

-- REFRESH
COMMENT ON TABLE public.campaigns IS 'Tabela de Campanhas com RLS Corrigido';

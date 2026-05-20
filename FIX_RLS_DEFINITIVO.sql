-- ==========================================
-- SCRIPT DEFINITIVO DE SEGURANÇA (RLS)
-- Substitui "Allow public read access" por regras rígidas de Multi-tenant
-- ==========================================

-- 1. Habilitar segurança em todas as tabelas afetadas
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_managers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;

-- 2. Limpar políticas abertas (se existirem)
DROP POLICY IF EXISTS "Allow public read access" ON public.clients;
DROP POLICY IF EXISTS "Allow public read access" ON public.ad_accounts;
DROP POLICY IF EXISTS "Allow public read access" ON public.campaigns;
DROP POLICY IF EXISTS "Allow public read access" ON public.reports;
DROP POLICY IF EXISTS "Allow public read access" ON public.business_managers;
DROP POLICY IF EXISTS "Allow public read access" ON public.permissions;
DROP POLICY IF EXISTS "Allow public read access" ON public.profiles;

-- Limpar qualquer outra política genérica
DROP POLICY IF EXISTS "Admin can do everything" ON public.clients;
DROP POLICY IF EXISTS "Client view own data" ON public.clients;

-- ==========================================
-- FUNÇÃO AUXILIAR (Para otimizar consultas RLS)
-- ==========================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.get_my_client_id()
RETURNS UUID
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT client_id FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

-- ==========================================
-- POLÍTICAS: PROFILES
-- ==========================================
-- Admin vê tudo / Cliente vê o próprio
CREATE POLICY "Profiles View" ON public.profiles FOR SELECT
USING ( public.is_admin() OR id = auth.uid() );

-- Admin de todas as formas / Autoupdate do próprio
CREATE POLICY "Profiles Update" ON public.profiles FOR UPDATE
USING ( public.is_admin() OR id = auth.uid() );

CREATE POLICY "Profiles Insert" ON public.profiles FOR INSERT
WITH CHECK ( public.is_admin() OR id = auth.uid() );

-- ==========================================
-- POLÍTICAS: CLIENTS
-- ==========================================
-- Admin vê todos / Cliente vê apenas o seu (baseado no client_id vinculado no profiles)
CREATE POLICY "Clients View" ON public.clients FOR SELECT
USING ( public.is_admin() OR id = public.get_my_client_id() );

CREATE POLICY "Clients All" ON public.clients FOR ALL
USING ( public.is_admin() );

-- ==========================================
-- POLÍTICAS: AD_ACCOUNTS
-- ==========================================
-- Admin vê todas / Cliente vê as contas atreladas ao seu Client ID
CREATE POLICY "Ad Accounts View" ON public.ad_accounts FOR SELECT
USING ( public.is_admin() OR client_id = public.get_my_client_id() );

CREATE POLICY "Ad Accounts All" ON public.ad_accounts FOR ALL
USING ( public.is_admin() );

-- ==========================================
-- POLÍTICAS: CAMPAIGNS
-- ==========================================
-- Admin vê todas / Cliente vê campanhas das suas próprias Ad Accounts
CREATE POLICY "Campaigns View" ON public.campaigns FOR SELECT
USING (
  public.is_admin() OR 
  account_id IN (
    SELECT id FROM public.ad_accounts 
    WHERE client_id = public.get_my_client_id()
  )
);

CREATE POLICY "Campaigns All" ON public.campaigns FOR ALL
USING ( public.is_admin() );

-- ==========================================
-- POLÍTICAS: BUSINESS_MANAGERS
-- ==========================================
-- Apenas admin interage com os BMs (Tokens, etc)
CREATE POLICY "BM All" ON public.business_managers FOR ALL
USING ( public.is_admin() );

-- ==========================================
-- POLÍTICAS: REPORTS & PERMISSIONS
-- ==========================================
-- Admin vê e edita tudo / Cliente vê os dele
CREATE POLICY "Reports View" ON public.reports FOR SELECT
USING ( public.is_admin() OR client_id = public.get_my_client_id() );

CREATE POLICY "Reports All" ON public.reports FOR ALL
USING ( public.is_admin() );

CREATE POLICY "Permissions View" ON public.permissions FOR SELECT
USING ( public.is_admin() OR client_id = public.get_my_client_id() );

CREATE POLICY "Permissions All" ON public.permissions FOR ALL
USING ( public.is_admin() );

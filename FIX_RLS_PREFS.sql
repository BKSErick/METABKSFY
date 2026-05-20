-- Corrige as politicas da tabela client_notification_prefs que estavam impedindo upsert pelo client
DROP POLICY IF EXISTS "Clients can view their own preferences" ON public.client_notification_prefs;
DROP POLICY IF EXISTS "Clients can insert their own preferences" ON public.client_notification_prefs;
DROP POLICY IF EXISTS "Clients can update their own preferences" ON public.client_notification_prefs;

-- Cria uma política única permissiva para o dono da linha
CREATE POLICY "Clients can manage their own preferences"
ON public.client_notification_prefs
FOR ALL
TO authenticated
USING ( auth.uid() = client_id )
WITH CHECK ( auth.uid() = client_id );

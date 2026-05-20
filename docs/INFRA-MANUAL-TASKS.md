# Infrastructure Manual Tasks: Meta Ads & CRM Stabilization

Este documento centraliza as tarefas manuais necessárias para ativar e estabilizar a infraestrutura de renovação de tokens e segurança.

## 🚀 Meta Token Auto-Refresh (Backlog META-STORY-005)

As seguintes tarefas devem ser executadas no Painel do Supabase para ativar o sistema de renovação automática de tokens do Meta.

### 1. Execução de Scripts SQL
No **SQL Editor** do projeto `meta-ads` no Supabase, execute os arquivos abaixo na ordem indicada:

1. **Tabela de Logs e View:**
   `apps/meta-ads/supabase/migrations/20260505000002_meta_token_refresh_logs.sql`
   - *Objetivo:* Cria a infraestrutura para auditoria de renovações.

2. **Ativação do Cron Job (pg_cron):**
   `apps/meta-ads/supabase/CREATE_META_TOKEN_REFRESH_CRON.sql`
   - *Objetivo:* Agenda a verificação diária automática via Edge Function.

3. **Endurecimento de Infraestrutura (Hardening):**
   `apps/meta-ads/supabase/migrations/20260505000003_meta_ads_hardening.sql`
   - *Objetivo:* Aplica constraints NOT NULL em `client_id` para garantir integridade e isolação.

### 2. Configuração de Secrets
No terminal (usando Supabase CLI) ou no painel de **Edge Functions > Secrets**, configure as seguintes variáveis:

```bash
supabase secrets set META_APP_ID="seu_app_id"
supabase secrets set META_APP_SECRET="seu_app_secret"
```

## 🔐 Segurança e Isolação (V7 Hardening)

### 1. Desabilitar Signups Públicos
Para o projeto CRM, garanta que o cadastro público está desativado para evitar acesso não autorizado.
- Vá em **Authentication > Settings > Auth Providers**.
- Desmarque **"Allow new users to sign up"**.

### 2. Auditoria de Tokens Vazados
- Revise se o arquivo `.env` local contém chaves `service_role`. Em caso positivo, rotacione as chaves no painel do Supabase imediatamente.

---
**Documentado por:** Antigravity (AI Architect)
**Data:** 2026-05-05

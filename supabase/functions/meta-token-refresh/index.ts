// meta-token-refresh — Renova tokens Meta próximos da expiração (60 dias → 60 dias)
// Chamado via cron a cada dia. Atualiza client_meta_connections + business_managers.
// AC3 (META-STORY-005): persiste resultados em meta_token_refresh_logs
// Ref: Estudo_Meta_API_NotebookLM.md — Ação 3 (Renovação Automática OAuth)

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const META_API_VERSION = 'v22.0'
const META_GRAPH_URL = `https://graph.facebook.com/${META_API_VERSION}`
const DAYS_BEFORE_EXPIRY = 10  // renovar quando faltam ≤ 10 dias

const corsHeaders = { 'Access-Control-Allow-Origin': '*' }

// ── Helpers ────────────────────────────────────────────────────────────────

async function persistLog(
  supabase: ReturnType<typeof createClient>,
  entry: {
    client_id?: string | null
    status: 'refreshed' | 'expired' | 'error' | 'system_check'
    old_expiry?: string | null
    new_expiry?: string | null
    reason?: string | null
    is_system?: boolean
  }
) {
  const { error } = await supabase.from('meta_token_refresh_logs').insert({
    ran_at: new Date().toISOString(),
    client_id: entry.client_id ?? null,
    status: entry.status,
    old_expiry: entry.old_expiry ?? null,
    new_expiry: entry.new_expiry ?? null,
    reason: entry.reason ?? null,
    is_system: entry.is_system ?? false,
  })
  if (error) {
    console.error('[meta-token-refresh] Falha ao persistir log:', error.message)
  }
}

// ── Main handler ──────────────────────────────────────────────────────────

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const serviceKey  = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const appId       = Deno.env.get('META_APP_ID')
  const appSecret   = Deno.env.get('META_APP_SECRET')

  if (!appId || !appSecret) {
    return new Response(JSON.stringify({ error: 'META_APP_ID ou META_APP_SECRET não configurados' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }

  const supabase = createClient(supabaseUrl, serviceKey)
  const cutoff   = new Date(Date.now() + DAYS_BEFORE_EXPIRY * 86400 * 1000).toISOString()

  // AC1/AC2: Buscar conexões que expiram nos próximos DAYS_BEFORE_EXPIRY dias
  const { data: connections, error: fetchErr } = await supabase
    .from('client_meta_connections')
    .select('id, client_id, access_token, token_expires_at, meta_user_name')
    .eq('status', 'active')
    .lte('token_expires_at', cutoff)

  if (fetchErr) {
    return new Response(JSON.stringify({ error: fetchErr.message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }

  const results: any[] = []

  for (const conn of (connections || [])) {
    try {
      const url = `${META_GRAPH_URL}/oauth/access_token?grant_type=fb_exchange_token&client_id=${appId}&client_secret=${appSecret}&fb_exchange_token=${conn.access_token}`
      const res  = await fetch(url)
      const data = await res.json()

      if (data.error) {
        // Token já inválido — marcar como expirado para alertar no UI
        await supabase
          .from('client_meta_connections')
          .update({ status: 'expired', updated_at: new Date().toISOString() })
          .eq('id', conn.id)

        // AC3: persistir log de falha
        await persistLog(supabase, {
          client_id: conn.client_id,
          status: 'expired',
          old_expiry: conn.token_expires_at,
          reason: data.error.message,
        })

        const entry = { client_id: conn.client_id, status: 'expired', reason: data.error.message }
        results.push(entry)
        console.error(`[meta-token-refresh] ❌ Token inválido para client ${conn.client_id}:`, data.error.message)
        continue
      }

      const newToken  = data.access_token
      const expiresIn = data.expires_in || 5184000  // 60 dias fallback
      const newExpiry = new Date(Date.now() + expiresIn * 1000).toISOString()

      await supabase
        .from('client_meta_connections')
        .update({
          access_token:     newToken,
          token_expires_at: newExpiry,
          status:           'active',
          updated_at:       new Date().toISOString(),
        })
        .eq('id', conn.id)

      // AC3: persistir log de sucesso
      await persistLog(supabase, {
        client_id: conn.client_id,
        status: 'refreshed',
        old_expiry: conn.token_expires_at,
        new_expiry: newExpiry,
      })

      const entry = { client_id: conn.client_id, status: 'refreshed', new_expiry: newExpiry }
      results.push(entry)
      console.log(`[meta-token-refresh] ✅ Renovado para client ${conn.client_id} (expira ${newExpiry})`)

    } catch (e: any) {
      // AC3: persistir log de erro inesperado
      await persistLog(supabase, {
        client_id: conn.client_id,
        status: 'error',
        old_expiry: conn.token_expires_at,
        reason: e.message,
      })

      results.push({ client_id: conn.client_id, status: 'error', reason: e.message })
      console.error(`[meta-token-refresh] Erro para client ${conn.client_id}:`, e.message)
    }
  }

  // Verificar também o System User Token global (business_managers)
  const { data: bmRows } = await supabase
    .from('business_managers')
    .select('id, name, bm_id')
    .eq('bm_id', 'SYSTEM_USER_TOKEN')
    .limit(1)

  const systemToken = bmRows?.[0]?.name
  if (systemToken) {
    try {
      const debugUrl  = `${META_GRAPH_URL}/debug_token?input_token=${systemToken}&access_token=${systemToken}`
      const debugRes  = await fetch(debugUrl)
      const debugData = await debugRes.json()
      const tokenInfo = debugData?.data || {}

      const isValid      = tokenInfo.is_valid === true
      const neverExpires = tokenInfo.expires_at === 0
      const expiresAt    = tokenInfo.expires_at ? new Date(tokenInfo.expires_at * 1000).toISOString() : null

      const systemEntry = {
        system_token: true,
        is_valid: isValid,
        expires_at: neverExpires ? 'never' : expiresAt,
        scopes: tokenInfo.scopes || [],
      }
      results.push(systemEntry)

      // AC3: persistir log de verificação do system token
      await persistLog(supabase, {
        client_id: null,
        status: 'system_check',
        new_expiry: neverExpires ? null : expiresAt,
        reason: isValid ? null : '❌ System User Token inválido — requer renovação manual',
        is_system: true,
      })

      if (!isValid) {
        await supabase.from('business_managers')
          .update({ token_status: 'expired' })
          .eq('bm_id', 'SYSTEM_USER_TOKEN')
        console.error('[meta-token-refresh] ❌ System User Token inválido — requer renovação manual')
      } else {
        console.log(`[meta-token-refresh] ✅ System Token válido (expira: ${neverExpires ? 'nunca' : expiresAt})`)
      }
    } catch (e: any) {
      await persistLog(supabase, {
        client_id: null,
        status: 'error',
        reason: e.message,
        is_system: true,
      })
      results.push({ system_token: true, status: 'error', reason: e.message })
    }
  }

  const summary = {
    checked_at: new Date().toISOString(),
    connections_checked: (connections || []).length,
    results,
  }

  console.log('[meta-token-refresh] Sumário:', JSON.stringify(summary))

  return new Response(JSON.stringify(summary), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
})

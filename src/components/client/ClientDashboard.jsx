import React from 'react';
import { C } from '../../lib/clientTheme';
import { useKpis, useCampaigns, useEngagementAnalytics } from '../../lib/hooks/useClientData';
import { ClientSettings } from './ClientSettings';
import { PrintableReport } from './PrintableReport';
import { MetaAIChat } from './MetaAIChat';
import { LeadsCenter } from './LeadsCenter';
import { SocialMediaView } from './SocialMediaView';
import { CampaignsView } from './CampaignsView';
import { ReportsView } from './ReportsView';
import { SuporteWhatsApp } from './SuporteWhatsApp';
import { TrendingUp, DollarSign, Target, Activity, CheckCircle2, AlertTriangle, MessageSquare, Sparkles, Link2 } from 'lucide-react';
import { GLOBAL_TICKET_MEDIO, GLOBAL_CONV_RATE } from '../../lib/metricsAggregator';
import { CreditAlert } from './CreditAlert';
import { fmtBRL, fmtN } from '../../data/db';
import { supabase } from '../../lib/supabase';
import { ConnectFacebookButton } from '../admin/ConnectFacebookButton';
import { ProfileRaioX } from '../shared/ProfileRaioX';

import { Badge } from '../Common';

const BadgeScore = ({ score }) => {
    const config = {
        excellent: { color: 'var(--green)', label: 'Excelente' },
        optimizing: { color: 'var(--amber)', label: 'Otimizando' },
        attention: { color: 'var(--red)', label: 'Atenção' },
        neutral: { color: 'var(--text-muted)', label: 'Aguardando Dados' }
    };
    const c = config[score] || config.neutral;
    return (
        <Badge color={c.color} variant="tonal" size="md" style={{ fontWeight: 800 }}>
            {score === 'excellent' && '🟢 '}
            {score === 'optimizing' && '🟡 '}
            {score === 'attention' && '🔴 '}
            {score === 'neutral' && '⚪ '}
            {c.label}
        </Badge>
    );
};

// Bloco: Análise do Especialista (Intelligent Insights)
const ExpertInsights = ({ m }) => {
    const spend = m.raw?.spend || 0;
    const leads = m.extended?.messagingLeads || m.extended?.totalLeads || m.raw?.leads || 0;
    const cpa = leads > 0 ? (spend / leads) : 0;
    const score = m.score || 'neutral';

    if (spend === 0) return null;

    let text = `Nas últimas semanas, investimos **${fmtBRL(spend)}** em campanhas ativas, gerando **${leads}** interações diretas (Leads/Mensagens). `;

    if (score === 'excellent') {
        text += `O custo por aquisição foi de **${fmtBRL(cpa)}**, o que indica uma performance **excelente** e altamente lucrativa para a marca. O tráfego está bem segmentado e os criativos estão convertendo acima da média. `;
    } else if (score === 'optimizing') {
        text += `O custo por aquisição (CPA) está em **${fmtBRL(cpa)}**. O volume está bom, mas identificamos oportunidades de otimizar os criativos para baratear este custo nas próximas semanas. `;
    } else if (score === 'attention') {
        text += `O custo por aquisição (CPA) de **${fmtBRL(cpa)}** está acima do ideal. Estamos realocando a verba para públicos mais engajados e pausando os anúncios que não trouxeram retorno imediato. `;
    } else {
        text += `O CPA atual é de **${fmtBRL(cpa)}**. Nossa equipe continua acompanhando e maturando os dados para as próximas decisões. `;
    }

    if (m.extended && m.extended.impressions > 0) {
        const ctr = m.extended.clicks > 0 ? ((m.extended.clicks / m.extended.impressions) * 100).toFixed(2) : 0;
        text += `Além disso, a marca alcançou **${m.extended.reach?.toLocaleString()} pessoas** na região, com os anúncios aparecendo na tela **${m.extended.impressions?.toLocaleString()} vezes**. A taxa de clique (CTR) está em **${ctr}%**. `;

        if (ctr > 1.5) text += `Isso confirma que a comunicação visual está chamando **muita atenção** do público alvo.`;
        else text += `Nosso próximo passo será focar em criativos novos para aumentar o volume de cliques e baratear a atenção.`;
    }

    return (
        <div style={{
            background: 'linear-gradient(145deg, rgba(16,185,129,0.08), rgba(0,0,0,0))',
            borderRadius: 20,
            padding: 32,
            border: `1px solid rgba(16,185,129,0.2)`,
            position: 'relative',
            overflow: 'hidden'
        }}>
            <div style={{ position: 'absolute', top: 0, right: 0, padding: 20, opacity: 0.1 }}>
                <Sparkles size={80} />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(16,185,129,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10B981' }}>
                    <Sparkles size={20} />
                </div>
                <div>
                    <h3 style={{ fontSize: 18, fontWeight: 900, color: '#10B981' }}>Análise do Especialista</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Leitura de performance e próximos passos</p>
                </div>
            </div>

            <p style={{ color: 'var(--text)', fontSize: 15, lineHeight: 1.7, position: 'relative', zIndex: 1 }}>
                {text.split('**').map((part, i) => i % 2 === 1 ? <strong key={i} style={{ color: '#fff', fontWeight: 900 }}>{part}</strong> : part)}
            </p>
        </div>
    );
};


// Bloco de Cartões (KPI) focados em Bussiness
const BizCard = ({ title, value, subValue, subLabel, subtitle, icon: Icon, isPrimary = false }) => (
    <div className={`card ${isPrimary ? 'card-glow' : ''}`} style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: 'center' }}>
            <div style={{ color: isPrimary ? 'var(--primary)' : 'var(--text-muted)', fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>{title}</div>
            <div style={{ padding: 8, background: isPrimary ? 'rgba(16, 185, 129, 0.15)' : 'var(--surf)', borderRadius: 10, color: isPrimary ? 'var(--primary)' : 'var(--text-muted)' }}>
                <Icon size={18} />
            </div>
        </div>
        <div>
            <div style={{ fontSize: 32, fontWeight: 900, color: 'var(--text)', letterSpacing: "-0.04em" }}>
                {value}
            </div>
            {subValue && (
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 700, marginTop: 4 }}>
                    <span style={{ color: String(subValue).startsWith('+') ? 'var(--green)' : (String(subValue).startsWith('-') ? 'var(--red)' : 'var(--text-muted)') }}>
                        {subValue}
                    </span>
                    <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>{subLabel}</span>
                </div>
            )}
        </div>
        {subtitle && (
            <div style={{ fontSize: 12, color: 'var(--text-dim)', lineHeight: 1.5, marginTop: 'auto', paddingTop: 12, borderTop: '1px border var(--border)', fontStyle: 'italic' }}>
                {subtitle}
            </div>
        )}
    </div>
);

// Bloco Visual de Funil (Motor de Aquisição)
const FunnelFlow = ({ spend, leads, sales }) => {
    const cpa = leads > 0 ? (spend / leads).toFixed(2) : '0.00';

    return (
        <div className="card" style={{ padding: 32 }}>
            <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 8 }}>Motor de Aquisição</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 32 }}>Como o investimento se transforma em clientes reais.</p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {/* Etapa 1: Topo do Funil */}
                <div style={{ background: 'var(--surf)', borderRadius: 12, padding: '16px 24px', borderLeft: `4px solid var(--text)` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Investimento em Tráfego</div>
                            <div style={{ fontSize: 24, fontWeight: 900 }}>{fmtBRL(spend)}</div>
                        </div>
                        <Activity size={24} style={{ color: 'var(--text-muted)', opacity: 0.5 }} />
                    </div>
                </div>

                {/* Etapa 2: Meio do Funil */}
                <div style={{ marginLeft: '4%', background: 'rgba(16, 185, 129, 0.1)', borderRadius: 12, padding: '16px 24px', borderLeft: `4px solid var(--primary)` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <div style={{ fontSize: 11, color: 'var(--primary)', fontWeight: 700, textTransform: 'uppercase' }}>Oportunidades (Leads)</div>
                            <div style={{ fontSize: 24, fontWeight: 900 }}>{leads.toLocaleString()} contatos</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--primary)' }}>CPA: {fmtBRL(cpa)}</div>
                            <div style={{ fontSize: 10, color: 'var(--text-dim)' }}>Interações Diretas</div>
                        </div>
                    </div>
                </div>

                {/* Etapa 3: Fundo do Funil */}
                <div style={{ marginLeft: '8%', background: sales > 0 ? 'rgba(56, 189, 248, 0.1)' : 'var(--surf)', borderRadius: 12, padding: '16px 24px', opacity: sales > 0 ? 1 : 0.6, borderLeft: `4px solid ${sales > 0 ? 'var(--blue)' : 'var(--text-dim)'}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <div style={{ fontSize: 11, color: sales > 0 ? 'var(--blue)' : 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Vendas Estimadas</div>
                            <div style={{ fontSize: 24, fontWeight: 900 }}>{sales > 0 ? `${sales.toLocaleString()} clientes` : 'Aguardando volume'}</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: 14, fontWeight: 800, color: sales > 0 ? 'var(--blue)' : 'var(--text-muted)' }}>Ticket Médio</div>
                            <div style={{ fontSize: 10, color: 'var(--text-dim)' }}>{fmtBRL(GLOBAL_TICKET_MEDIO)}</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Bloco 4: Inteligência (Melhor e Pior)
const IntelligencePanel = ({ campaigns }) => {
    if (!campaigns || campaigns.length === 0) return null;

    // Sort campaigns based on our new unified 'ssot' prop representing profit or leads
    const sortedByLucro = [...campaigns].sort((a, b) => (b.ssot?.profit || 0) - (a.ssot?.profit || 0));
    const hero = sortedByLucro[0];
    const villian = [...sortedByLucro].reverse().find(c => c.spend > 50) || sortedByLucro[sortedByLucro.length - 1];

    return (
        <div style={{ background: C.card, borderRadius: 20, border: `1px solid ${C.border}`, overflow: "hidden" }}>
            <div style={{ padding: 24, borderBottom: `1px solid ${C.border}` }}>
                <h3 style={{ fontSize: 18, fontWeight: 800 }}>Inteligência de Escala</h3>
                <p style={{ color: C.muted, fontSize: 14 }}>Nossa auditoria cruzada indicando onde os holofotes estão.</p>
            </div>
            <div style={{ display: 'flex' }}>
                {/* HERO */}
                {hero && (
                    <div style={{ flex: 1, padding: 32, borderRight: `1px solid ${C.border}` }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#10B981', background: 'rgba(16,185,129,0.1)', padding: '6px 12px', borderRadius: 8, fontWeight: 700, fontSize: 12, marginBottom: 16 }}>
                            <TrendingUp size={16} /> CAMPANHA REVELAÇÃO
                        </div>
                        <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 6 }}>{hero.name}</div>
                        <div style={{ fontSize: 14, color: C.muted, marginBottom: 24 }}>Gerou o maior volume de lucro líquido na esteira atual.</div>

                        <div style={{ display: 'flex', gap: 24 }}>
                            <div><div style={{ fontSize: 11, color: C.dim, textTransform: 'uppercase', fontWeight: 700 }}>Lucro Estimado</div><div style={{ fontSize: 18, fontWeight: 800 }}>R$ {(hero.ssot?.profit || 0).toLocaleString()}</div></div>
                            <div><div style={{ fontSize: 11, color: C.dim, textTransform: 'uppercase', fontWeight: 700 }}>Oportunidades</div><div style={{ fontSize: 18, fontWeight: 800 }}>{hero.leads}</div></div>
                        </div>
                    </div>
                )}

                {/* VILLIAN (Atenção) */}
                {villian && villian.id !== hero.id && (
                    <div style={{ flex: 1, padding: 32 }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#F59E0B', background: 'rgba(245,158,11,0.1)', padding: '6px 12px', borderRadius: 8, fontWeight: 700, fontSize: 12, marginBottom: 16 }}>
                            <AlertTriangle size={16} /> EM OTIMIZAÇÃO (ALERTA)
                        </div>
                        <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 6 }}>{villian.name}</div>
                        <div style={{ fontSize: 14, color: C.muted, marginBottom: 24 }}>Está com um custo por aquisição elevado. Ações formatadas pela equipe.</div>

                        <div style={{ display: 'flex', gap: 24 }}>
                            <div><div style={{ fontSize: 11, color: C.dim, textTransform: 'uppercase', fontWeight: 700 }}>Custo por Lead</div><div style={{ fontSize: 18, fontWeight: 800 }}>{fmtBRL(villian.ssot?.cpa || 0)}</div></div>
                            <div><div style={{ fontSize: 11, color: C.dim, textTransform: 'uppercase', fontWeight: 700 }}>Leads Fracos</div><div style={{ fontSize: 18, fontWeight: 800 }}>{villian.leads}</div></div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};




export const ClientDashboard = ({ user, activeTab, onLogout }) => {
    const [creativePeriod, setCreativePeriod] = React.useState('last_30d');
    const [hasAccounts, setHasAccounts] = React.useState(null); // null = loading, true/false
    const [oauthConnected, setOauthConnected] = React.useState(false);

    const kpis = useKpis(user?.id);
    const campaigns = useCampaigns(user?.id, creativePeriod);
    const engagementAnalytics = useEngagementAnalytics(user?.id);

    // Check if client has any ad accounts or OAuth connections
    React.useEffect(() => {
        if (!user?.id) return;
        const check = async () => {
            try {
                // Check ad_accounts
                const accRes = await supabase.from('ad_accounts').select('*', { count: 'exact', head: true }).eq('client_id', user.id);
                const accCount = accRes.count || 0;
                setHasAccounts(accCount > 0);

                // Check OAuth connections (table may not exist)
                try {
                    const connRes = await supabase.from('client_meta_connections').select('*', { count: 'exact', head: true }).eq('client_id', user.id).eq('status', 'active');
                    setOauthConnected((connRes.count || 0) > 0);
                } catch (_) {
                    setOauthConnected(false);
                }
            } catch (e) {
                console.warn('Error checking accounts:', e);
                setHasAccounts(true); // fallback: assume connected to avoid blocking
                setOauthConnected(false);
            }
        };
        check();
    }, [user?.id]);

    if (kpis.loading || hasAccounts === null) {
        return (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: '60vh', color: 'var(--text-muted)' }}>
                <div className="spinner" style={{ width: 42, height: 42, border: `3px solid var(--border)`, borderTop: `3px solid var(--primary)`, borderRadius: '50%', animation: 'spin 1s linear infinite', marginBottom: 24 }} />
                <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)', letterSpacing: '-0.2px' }}>Analisando Performance...</div>
                <div style={{ fontSize: 13, color: 'var(--text-dim)', marginTop: 8 }}>Sincronizando dados dos Pixels e APIs</div>
            </div>
        );
    }

    const m = kpis.data || null;
    const hasData = m && m.raw && m.raw.spend > 0;

    // --- ONBOARDING: Client has NO ad accounts AND NO OAuth connection ---
    if (!hasAccounts && !oauthConnected && activeTab === 'dashboard') {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', padding: 40 }} className="fadeup">
                <div style={{
                    background: C.card, borderRadius: 24, border: `1px solid ${C.border}`,
                    padding: '56px 48px', textAlign: 'center', maxWidth: 560, width: '100%',
                    boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
                }}>
                    {/* Icon */}
                    <div style={{
                        background: 'linear-gradient(145deg, rgba(24,119,242,0.15), rgba(16,185,129,0.1))',
                        width: 88, height: 88, borderRadius: '50%',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        margin: '0 auto 28px',
                        border: '1px solid rgba(24,119,242,0.2)'
                    }}>
                        <Link2 size={40} color="#1877F2" />
                    </div>

                    <h2 style={{ fontSize: 26, fontWeight: 900, color: C.text, marginBottom: 12, letterSpacing: '-0.02em' }}>
                        Conecte seu Facebook
                    </h2>
                    <p style={{ color: C.muted, fontSize: 15, lineHeight: 1.7, marginBottom: 32, maxWidth: 420, margin: '0 auto 32px' }}>
                        Para visualizar seus relatórios e métricas, conecte sua conta do Facebook/Instagram.
                        Seus dados ficarão disponíveis automaticamente após a conexão.
                    </p>

                    {/* Facebook Connect Button */}
                    <ConnectFacebookButton clientId={user?.id} onConnected={() => {
                        setOauthConnected(true);
                        window.location.reload();
                    }} />

                    {/* Segurança note */}
                    <div style={{
                        marginTop: 28, background: 'rgba(255,255,255,0.02)',
                        border: `1px solid ${C.border}`, borderRadius: 14,
                        padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 10,
                        justifyContent: 'center'
                    }}>
                        <CheckCircle2 size={16} color="#10B981" />
                        <span style={{ color: C.dim, fontSize: 12, fontWeight: 600 }}>
                            Conexão segura via Facebook Login — seus dados ficam protegidos
                        </span>
                    </div>
                </div>
            </div>
        );
    }

    if (!hasData && activeTab === 'dashboard') {
        return (
            <div style={{ background: C.card, borderRadius: 20, border: `1px solid ${C.border}`, padding: 48, textAlign: "center", maxWidth: 600, margin: "40px auto" }}>
                <div style={{ background: "rgba(0, 255, 148, 0.1)", width: 80, height: 80, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 24px", color: C.primary }}>
                    <Target size={40} />
                </div>
                <h2 style={{ fontSize: 24, fontWeight: 800, color: C.text, marginBottom: 12 }}>Conectando a Torre de Comando</h2>
                <p style={{ color: C.muted, fontSize: 15, lineHeight: 1.6, marginBottom: 32 }}>
                    Seu gestor de performance está aquecendo os motores da sua conta dentro da Meta.
                    Assim que a primeira verba monetizar e os rastros financeiros se iniciarem, sua Mesa de Resultados aparecerá aqui.
                </p>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 20px', background: 'rgba(255,255,255,0.03)', borderRadius: 12, border: `1px solid ${C.border}`, fontSize: 13, color: C.dim, fontWeight: 700 }}>
                    <Activity size={16} /> Monitoramento Estrito Ativado
                </div>
            </div>
        );
    }

    // TAB: CAMPANHAS (VISÃO DETALHADA)
    if (activeTab === 'campaigns') {
        const PERIOD_OPTIONS = [
            { value: 'last_7d', label: '7 dias' },
            { value: 'last_30d', label: '30 dias' },
            { value: 'last_90d', label: '90 dias' },
            { value: 'this_month', label: 'Este mês' },
        ];

        const statusConfig = {
            active: { color: 'var(--green)', label: 'Ativa' },
            paused: { color: 'var(--amber)', label: 'Pausada' },
            archived: { color: 'var(--text-dim)', label: 'Arquivada' },
            deleted: { color: 'var(--red)', label: 'Removida' },
        };

        const cols = [
            { key: 'name', label: 'Campanha', width: '28%' },
            { key: 'status', label: 'Status', width: '10%' },
            { key: 'spend', label: 'Investido', width: '12%' },
            { key: 'leads', label: 'Leads', width: '9%' },
            { key: 'cpa', label: 'CPA', width: '10%' },
            { key: 'ctr', label: 'CTR', width: '9%' },
            { key: 'clicks', label: 'Cliques', width: '9%' },
            { key: 'profit', label: 'Lucro Est.', width: '13%' },
        ];

        return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24, paddingBottom: 48 }} className="fadeup">
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
                    <div>
                        <h1 style={{ fontSize: 28, fontWeight: 900, color: 'var(--text)', marginBottom: 4, letterSpacing: '-0.3px' }}>
                            Campanhas Detalhadas
                        </h1>
                        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
                            Performance granular por campanha no Meta Ads
                        </p>
                    </div>
                    {/* Period selector */}
                    <div className="pill-input" style={{ width: 'auto', padding: 4, display: 'flex', gap: 2 }}>
                        {PERIOD_OPTIONS.map(opt => (
                            <button
                                key={opt.value}
                                onClick={() => setCreativePeriod(opt.value)}
                                className={creativePeriod === opt.value ? 'active' : ''}
                                style={{
                                    padding: '6px 14px', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer',
                                    border: 'none',
                                    background: creativePeriod === opt.value ? 'var(--surf)' : 'transparent',
                                    color: creativePeriod === opt.value ? 'var(--primary)' : 'var(--text-dim)',
                                    transition: 'all 0.2s',
                                    boxShadow: creativePeriod === opt.value ? '0 2px 8px rgba(0,0,0,0.2)' : 'none'
                                }}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Loading */}
                {campaigns.loading && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 200, color: C.muted, gap: 12 }}>
                        <div className="spinner" style={{ width: 28, height: 28, border: `3px solid ${C.border}`, borderTop: `3px solid ${C.primary}`, borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                        Carregando campanhas...
                    </div>
                )}

                {/* Empty state */}
                {!campaigns.loading && campaigns.data.length === 0 && (
                    <div style={{ background: C.card, borderRadius: 20, border: `1px solid ${C.border}`, padding: 48, textAlign: 'center' }}>
                        <Target size={40} style={{ color: C.muted, marginBottom: 16, opacity: 0.5 }} />
                        <h3 style={{ fontSize: 18, fontWeight: 800, color: C.text, marginBottom: 8 }}>Nenhuma campanha encontrada</h3>
                        <p style={{ color: C.muted, fontSize: 14 }}>Não há campanhas ativas ou com dados no período selecionado.</p>
                    </div>
                )}

                {/* Table */}
                {!campaigns.loading && campaigns.data.length > 0 && (
                    <div style={{ background: C.card, borderRadius: 20, border: `1px solid ${C.border}`, overflow: 'hidden' }}>
                        {/* Table header */}
                        <div style={{ display: 'grid', gridTemplateColumns: cols.map(c => c.width).join(' '), padding: '14px 24px', borderBottom: `1px solid ${C.border}`, background: 'rgba(255,255,255,0.02)' }}>
                            {cols.map(col => (
                                <div key={col.key} style={{ fontSize: 11, fontWeight: 700, color: C.dim, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                                    {col.label}
                                </div>
                            ))}
                        </div>

                        {/* Rows */}
                        {campaigns.data.map((camp, i) => {
                            const st = statusConfig[camp.status] || statusConfig.archived;
                            const cpa = camp.ssot?.cpa ?? (camp.leads > 0 ? (camp.spend / camp.leads) : 0);
                            const profit = camp.ssot?.profit ?? 0;
                            const profitPositive = profit >= 0;

                            return (
                                <div
                                    key={camp.id || i}
                                    className="list-item"
                                    style={{
                                        display: 'grid',
                                        gridTemplateColumns: cols.map(c => c.width).join(' '),
                                        padding: '16px 24px',
                                        borderBottom: i < campaigns.data.length - 1 ? `1px solid var(--border)` : 'none',
                                        alignItems: 'center',
                                    }}
                                >
                                    {/* Nome */}
                                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', paddingRight: 12 }} title={camp.name}>
                                        {camp.name}
                                    </div>

                                    {/* Status */}
                                    <div>
                                        <Badge color={st.color} variant="tonal" size="sm">{st.label}</Badge>
                                    </div>

                                    {/* Investido */}
                                    <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text)' }}>
                                        {fmtBRL(camp.spend)}
                                    </div>

                                    {/* Leads */}
                                    <div style={{ fontSize: 14, fontWeight: 800, color: camp.leads > 0 ? 'var(--green)' : 'var(--text-dim)' }}>
                                        {fmtN(camp.leads)}
                                    </div>

                                    {/* CPA */}
                                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>
                                        {camp.leads > 0 ? fmtBRL(cpa) : <span style={{ color: 'var(--text-dim)' }}>—</span>}
                                    </div>

                                    {/* CTR */}
                                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>
                                        {camp.ctr > 0 ? `${Number(camp.ctr).toFixed(2)}%` : <span style={{ color: 'var(--text-dim)' }}>—</span>}
                                    </div>

                                    {/* Cliques */}
                                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>
                                        {fmtN(camp.clicks)}
                                    </div>

                                    {/* Lucro Est. */}
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <span style={{ fontSize: 13, fontWeight: 900, color: profitPositive ? 'var(--green)' : 'var(--red)' }}>
                                            {fmtBRL(profit)}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}

                        {/* Footer totals */}
                        {(() => {
                            const totalSpend = campaigns.data.reduce((s, c) => s + c.spend, 0);
                            const totalLeads = campaigns.data.reduce((s, c) => s + c.leads, 0);
                            const totalProfit = campaigns.data.reduce((s, c) => s + (c.ssot?.profit ?? 0), 0);
                            const avgCtr = campaigns.data.length > 0 ? campaigns.data.reduce((s, c) => s + c.ctr, 0) / campaigns.data.length : 0;
                            const totalClicks = campaigns.data.reduce((s, c) => s + c.clicks, 0);
                            const avgCpa = totalLeads > 0 ? totalSpend / totalLeads : 0;
                            return (
                                <div style={{ display: 'grid', gridTemplateColumns: cols.map(c => c.width).join(' '), padding: '16px 24px', background: 'var(--surf)', borderTop: '2px solid var(--border)' }}>
                                    <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>TOTAL</div>
                                    <div />
                                    <div style={{ fontSize: 14, fontWeight: 900, color: 'var(--text)' }}>{fmtBRL(totalSpend)}</div>
                                    <div style={{ fontSize: 14, fontWeight: 900, color: 'var(--green)' }}>{fmtN(totalLeads)}</div>
                                    <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text)' }}>{totalLeads > 0 ? fmtBRL(avgCpa) : '—'}</div>
                                    <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text)' }}>{avgCtr > 0 ? `${avgCtr.toFixed(2)}%` : '—'}</div>
                                    <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text)' }}>{fmtN(totalClicks)}</div>
                                    <div style={{ fontSize: 13, fontWeight: 900, color: totalProfit >= 0 ? 'var(--green)' : 'var(--red)' }}>{fmtBRL(totalProfit)}</div>
                                </div>
                            );
                        })()}
                    </div>
                )}
            </div>
        );
    }

    if (activeTab === 'settings') {
        return <ClientSettings user={user} onLogout={onLogout} />;
    }

    if (activeTab === 'leads') {
        return <LeadsCenter user={user} />;
    }

    if (activeTab === 'social_media') {
        return <SocialMediaView user={user} />;
    }

    if (activeTab === 'campaigns') {
        return <CampaignsView user={user} />;
    }

    if (activeTab === 'reports') {
        return <ReportsView user={user} kpis={kpis.data} campaigns={campaigns.data} />;
    }

    if (activeTab === 'support') {
        return <SuporteWhatsApp />;
    }

    // TAB PRINCIPAL: DASHBOARD EXECUTIVE (BUSINESS OWNER VIEW)
    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 32, paddingBottom: 60 }} className="fadeup">

            {/* HERDER E SCORE */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 20 }}>
                <div>
                    <h1 style={{ fontSize: 32, fontWeight: 900, marginBottom: 6, letterSpacing: '-0.8px', color: 'var(--text)' }}>Resumo Executivo</h1>
                    <p style={{ color: 'var(--text-muted)', fontSize: 15 }}>Resultados financeiros projetados e performance direta em tempo real.</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <CreditAlert clientId={user?.id} />
                    <div style={{ height: 32, width: 1, background: 'var(--border)' }} />
                    <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-dim)', textTransform: 'uppercase', marginBottom: 6, letterSpacing: '0.5px' }}>Status Geral</div>
                        <BadgeScore score={m.score} />
                    </div>
                </div>
            </div>

            {/* BLOCO 1 E 2 MESCLADOS: OVERVIEW FINANCEIRO (KPI GRID) */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 24 }}>
                <BizCard
                    title="Lucro Estimado"
                    value={fmtBRL(m.profit || 0)}
                    subValue={(() => {
                        const roi = m.roi || 0;
                        const profit = m.profit || 0;
                        if (profit < 0) return `-${Math.abs(roi)}%`;
                        return roi > 0 ? `+${roi}%` : '0%';
                    })()}
                    subLabel="ROI"
                    icon={DollarSign}
                    isPrimary={true}
                    subtitle={(() => {
                        const profit = m.profit || 0;
                        if (profit < 0) return 'O investimento ainda está em fase de maturação. Os leads gerados podem converter em vendas nos próximos dias.';
                        if (profit > 0) return 'Retorno positivo! O investimento está gerando lucro além do custo operacional.';
                        return null;
                    })()}
                />
                <BizCard
                    title="Oportunidades Geradas"
                    value={m.extended?.totalLeads ?? m.raw?.leads ?? 0}
                    subValue={m.sales > 0 ? `${m.sales}` : null}
                    subLabel={m.sales > 0 ? `vendas projetadas` : null}
                    icon={MessageSquare}
                    subtitle={(() => {
                        const formL = m.extended?.leads || 0;
                        const msgL = m.extended?.messagingLeads || 0;
                        const breakdown = [];
                        if (formL > 0) breakdown.push(`${formL} form`);
                        if (msgL > 0) breakdown.push(`${msgL} msg`);
                        const parts = breakdown.length > 0 ? `(${breakdown.join(' + ')}) — ` : '';
                        return m.sales > 0
                            ? `${parts}Taxa de conv. de ${GLOBAL_CONV_RATE * 100}%`
                            : `${parts}Potencial de vendas cresce com o volume de leads.`;
                    })()}
                />
                <BizCard
                    title="Visualizações da Marca"
                    value={(m.extended?.impressions || 0).toLocaleString()}
                    subValue={`${(m.extended?.reach || 0).toLocaleString()}`}
                    subLabel="alcance único"
                    icon={Target}
                    subtitle="Volume total de vezes que sua marca apareceu para o público"
                />
                <BizCard
                    title="Custos da Operação"
                    value={fmtBRL(m.raw?.spend || 0)}
                    subValue={(() => {
                        const leads = m.extended?.totalLeads ?? m.raw?.leads ?? 0;
                        const spend = m.raw?.spend || 0;
                        const cpa = leads > 0 ? (spend / leads).toFixed(2) : '0.00';
                        return fmtBRL(Number(cpa));
                    })()}
                    subLabel="Investido por Lead"
                    icon={Activity}
                    subtitle="Eficiência financeira na conquista de novos interessados"
                />
            </div>

            {/* BLOCOS CENTRAIS (FUNIL) */}
            <FunnelFlow spend={m.raw?.spend || 0} leads={m.extended?.totalLeads || m.raw?.leads || 0} sales={m.sales || 0} />


            {/* RAIO-X DO PERFIL (ENGAGEMENT ANALYTICS) */}
            {!engagementAnalytics.loading && engagementAnalytics.data && (
                <ProfileRaioX data={engagementAnalytics.data} />
            )}

            {/* BLOCO INTELLIGENCE DE CAMPANHAS */}
            <IntelligencePanel campaigns={campaigns.data} />

            {/* ANÁLISE IA DO ESPECIALISTA */}
            <ExpertInsights m={m} />

            {/* RELATORIO PDF OCULTO */}
            <div style={{ position: 'absolute', top: -9999, left: -9999, zIndex: -1 }}>
                <PrintableReport user={user} kpis={m} campaigns={campaigns.data} />
            </div>

            <MetaAIChat clientId={user?.id} />
        </div>
    );
};


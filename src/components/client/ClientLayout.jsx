import React, { useState } from 'react';
import { C } from '../../lib/clientTheme';
import { LayoutDashboard, Megaphone, FileText, ShoppingBag, Settings, MessageCircle, Menu, X, LogOut, ChevronDown, ChevronLeft, Download, Inbox, RefreshCw, Smartphone } from 'lucide-react';
import { supabase } from "../../lib/supabase";
import { clearMetaCache } from '../../lib/meta';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

const SidebarItem = ({ id, icon: Icon, label, active, onClick, collapsed }) => (
    <div
        data-tab={id}
        onClick={onClick}
        style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "12px 16px",
            margin: "4px 0",
            borderRadius: 12,
            cursor: "pointer",
            background: active ? "rgba(0, 255, 148, 0.1)" : "transparent",
            borderLeft: active ? `3px solid ${C.primary}` : "3px solid transparent",
            color: active ? C.primary : C.muted,
            transition: "all 0.2s ease"
        }}
    >
        <Icon size={20} strokeWidth={active ? 2.5 : 2} />
        {!collapsed && <span style={{ fontWeight: active ? 600 : 500, whiteSpace: "nowrap" }}>{label}</span>}
    </div>
);

export const ClientLayout = ({ children, user, onLogout, onBackToAdmin }) => {
    const [collapsed, setCollapsed] = useState(false);
    const [activeTab, setActiveTabRaw] = useState(() => sessionStorage.getItem('client_activeTab') || 'dashboard');
    const setActiveTab = (tab) => { sessionStorage.setItem('client_activeTab', tab); setActiveTabRaw(tab); };
    const [realClient, setRealClient] = useState(null);
    const [isExporting, setIsExporting] = useState(false);

    const handleExportPDF = async () => {
        // Agora busca o template A4 escondido e não a tela!
        const input = document.getElementById('pdf-report-template');
        if (!input) {
            alert("Aguarde o carregamento completo do dashboard para gerar o PDF.");
            return;
        }

        setIsExporting(true);
        try {
            const canvas = await html2canvas(input, {
                scale: 2, // Melhor qualidade
                backgroundColor: '#ffffff',
                useCORS: true
            });

            const imgData = canvas.toDataURL('image/png');

            // A4 page setup
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            pdf.save(`Relatorio_Performance_${user?.name || 'Cliente'}.pdf`);
        } catch (error) {
            console.error("Erro ao gerar PDF:", error);
            alert("Não foi possível gerar o PDF. Verifique o console.");
        } finally {
            setIsExporting(false);
        }
    };

    React.useEffect(() => {
        if (!user?.id || user.id === 'admin') return;
        const fetchRealClient = async () => {
            const { data } = await supabase.from('clients').select('name, ad_accounts(meta_id)').eq('id', user.id).single();
            if (data) setRealClient(data);
        };
        fetchRealClient();
    }, [user?.id]);

    const menuItems = [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'campaigns', label: 'Campanhas', icon: Megaphone },
        { id: 'leads', label: 'Central de Leads', icon: Inbox },
        { id: 'social_media', label: 'Social Media', icon: Smartphone },
        { id: 'reports', label: 'Relatórios', icon: FileText },
        { id: 'settings', label: 'Configurações', icon: Settings },
        { id: 'support', label: 'Suporte WhatsApp', icon: MessageCircle },
    ];

    return (
        <div style={{ display: "flex", minHeight: "100vh", background: C.bg, color: C.text, fontFamily: "'Inter', sans-serif" }}>

            {/* SIDEBAR */}
            <div style={{
                width: collapsed ? 80 : 260,
                background: C.card,
                borderRight: `1px solid ${C.border}`,
                display: "flex",
                flexDirection: "column",
                transition: "width 0.3s ease",
                position: "fixed",
                height: "100vh",
                zIndex: 50
            }}>
                {/* Logo Area */}
                <div style={{ padding: collapsed ? "20px 0" : "20px 24px 10px", display: "flex", flexDirection: "column", gap: 16 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: collapsed ? "center" : "space-between" }}>
                        {!collapsed && <div style={{ fontSize: 20, fontWeight: 800, background: C.gradientPrimary, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>METAREPORTS</div>}
                        <div onClick={() => setCollapsed(!collapsed)} style={{ cursor: "pointer", color: C.muted }}><Menu size={20} /></div>
                    </div>

                    {!collapsed && realClient && (
                        <div style={{ padding: "10px 14px", background: "rgba(0,0,0,0.2)", borderRadius: 10, border: `1px solid ${C.border}` }}>
                            <div style={{ fontSize: 13, fontWeight: 700, color: C.text, textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>{realClient.name}</div>
                            {realClient.ad_accounts?.[0]?.meta_id && (
                                <div style={{ fontSize: 11, color: C.muted, marginTop: 4, fontFamily: "monospace" }}>ID: {realClient.ad_accounts[0].meta_id}</div>
                            )}
                        </div>
                    )}
                </div>

                {/* Menu */}
                <div style={{ flex: 1, padding: "20px 12px", overflowY: "auto" }}>
                    {menuItems.map(item => (
                        <SidebarItem
                            key={item.id}
                            {...item}
                            active={activeTab === item.id}
                            collapsed={collapsed}
                            onClick={() => setActiveTab(item.id)}
                        />
                    ))}
                </div>

                {/* User Profile Footer */}
                <div style={{ padding: 20, borderTop: `1px solid ${C.border}` }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12, overflow: "hidden" }}>
                        <div style={{ width: 40, height: 40, borderRadius: 12, background: C.border, display: "flex", alignItems: "center", justifyContent: "center", color: C.primary, fontWeight: 700 }}>
                            {realClient?.name?.[0] || user?.name?.[0] || "C"}
                        </div>
                        {!collapsed && (
                            <div style={{ flex: 1, overflow: "hidden" }}>
                                <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{realClient?.name || user?.name || "Cliente"}</div>
                                <div onClick={onLogout} style={{ fontSize: 11, color: C.danger, cursor: "pointer", display: "flex", alignItems: "center", gap: 4, marginTop: 2 }}>
                                    <LogOut size={10} /> Sair
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* MAIN CONTENT AREA */}
            <div style={{ flex: 1, marginLeft: collapsed ? 80 : 260, transition: "margin-left 0.3s ease", display: "flex", flexDirection: "column" }}>

                {onBackToAdmin && (
                    <div style={{
                        background: 'rgba(234, 179, 8, 0.15)',
                        borderBottom: '1px solid rgba(234, 179, 8, 0.4)',
                        color: '#fff',
                        padding: '10px 32px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontWeight: 600,
                        fontSize: 13,
                        zIndex: 60,
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span>⚠️</span>
                            <span style={{ color: '#fff' }}>Modo Auditoria: Você está visualizando o painel exatamente como o cliente vê.</span>
                        </div>
                        <button
                            onClick={onBackToAdmin}
                            style={{
                                background: 'rgba(255,255,255,0.1)',
                                border: '1px solid rgba(255,255,255,0.25)',
                                color: '#fff',
                                padding: '6px 16px',
                                borderRadius: 8,
                                cursor: 'pointer',
                                fontWeight: 700,
                                fontSize: 13,
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                                transition: 'background .2s',
                            }}
                            onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
                            onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                        >
                            <ChevronLeft size={16} />
                            Voltar ao Painel Admin
                        </button>
                    </div>
                )}

                {/* HEADER */}
                <div style={{
                    height: 80,
                    borderBottom: `1px solid ${C.border}`,
                    background: `${C.bg}cc`,
                    backdropFilter: "blur(10px)",
                    position: "sticky",
                    top: 0,
                    zIndex: 40,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "0 32px"
                }}>
                    <div>
                        <h1 style={{ fontSize: 24, fontWeight: 700 }}>Visão Geral</h1>
                        <div style={{ fontSize: 12, color: C.muted }}>Última atualização: Hoje, 14:30</div>
                    </div>

                    <div style={{ display: "flex", gap: 16 }}>
                        {/* Quick Filters Mockup */}
                        <button
                            onClick={() => { clearMetaCache(); window.location.reload(); }}
                            style={{ background: C.card, border: `1px solid ${C.border}`, color: C.muted, padding: "8px 16px", borderRadius: 8, fontSize: 13, display: "flex", alignItems: "center", gap: 8, cursor: "pointer", transition: 'all 0.2s' }}
                            title="Clique para atualizar dados"
                        >
                            <RefreshCw size={14} />
                            Dados Sincronizados
                        </button>
                        <button
                            onClick={handleExportPDF}
                            disabled={isExporting}
                            style={{ background: isExporting ? C.muted : C.primary, color: "#000", border: "none", padding: "8px 20px", borderRadius: 8, fontWeight: 600, fontSize: 13, cursor: isExporting ? "wait" : "pointer", display: "flex", alignItems: "center", gap: 8 }}
                        >
                            <Download size={16} />
                            {isExporting ? "Gerando PDF..." : "Exportar PDF"}
                        </button>
                    </div>
                </div>

                {/* CONTENT */}
                <div id="pdf-content" style={{ padding: 32, flex: 1 }}>
                    {/* Render children passed or control state here */}
                    {React.Children.map(children, child => React.cloneElement(child, { activeTab }))}
                </div>
            </div>
        </div>
    );
};

import React from 'react';
import { useReports } from '../../lib/hooks/useClientData';
import { motion } from 'framer-motion';

const ClientReports = ({ clientId }) => {
    const { data: reports, loading } = useReports(clientId);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <header>
                <h1 className="text-2xl font-bold text-white mb-2">Relatórios Gerados</h1>
                <p className="text-gray-400">Histórico de relatórios de performance enviados via WhatsApp.</p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {(reports || []).length === 0 ? (
                    <div className="col-span-full py-12 text-center backstagefy-glass-card">
                        <span className="material-symbols-outlined text-4xl text-gray-600 mb-2">description</span>
                        <p className="text-gray-500">Nenhum relatório encontrado para sua conta.</p>
                    </div>
                ) : (
                    reports.map((report) => (
                        <motion.div
                            key={report.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="backstagefy-glass-card p-6 flex flex-col justify-between"
                        >
                            <div>
                                <div className="flex items-center justify-between mb-4">
                                    <span className="text-[10px] uppercase tracking-widest font-bold text-primary px-2 py-1 bg-primary/10 rounded">
                                        {report.status === 'ready' ? 'Disponível' : 'Processando'}
                                    </span>
                                    <span className="text-xs text-gray-500">{report.date}</span>
                                </div>
                                <h3 className="text-lg font-medium text-white mb-1 line-clamp-2">
                                    {report.title}
                                </h3>
                                <p className="text-xs text-gray-500 mb-4">{report.size}</p>
                            </div>

                            <div className="flex items-center gap-3">
                                {report.url && (
                                    <a
                                        href={report.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex-1 text-center py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white hover:bg-white/10 transition-all font-medium"
                                    >
                                        Visualizar
                                    </a>
                                )}
                                <button
                                    onClick={() => report.url && window.open(report.url)}
                                    disabled={!report.url}
                                    className="p-2 bg-primary/10 text-primary border border-primary/20 rounded-lg hover:bg-primary/20 transition-all"
                                    title="Download PDF"
                                >
                                    <span className="material-symbols-outlined text-base">download</span>
                                </button>
                            </div>
                        </motion.div>
                    ))
                )}
            </div>
        </div>
    );
};

export default ClientReports;

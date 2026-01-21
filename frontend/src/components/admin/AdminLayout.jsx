import React, { useState, useEffect, useCallback } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router';
import { Menu, Loader2, Mail, X, CheckCheck, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';

import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { Button, Tooltip } from '@/components/ui';
import AdminSidebar from '@/components/admin/AdminSidebar';
import ConfirmModal from '@/components/ConfirmModal';

const AdminLayout = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [confirmAction, setConfirmAction] = useState(null);
    const [confirmConfig, setConfirmConfig] = useState({ title: '', message: '', type: 'danger' });
    const [loggingOut, setLoggingOut] = useState(false);
    
    const [hasActiveTask, setHasActiveTask] = useState(false);
    const [activeJobsCount, setActiveJobsCount] = useState(0);
    const [isTaskAlertVisible, setIsTaskAlertVisible] = useState(true);
    const [showSuccessAlert, setShowSuccessAlert] = useState(false);
    
    // New state for long info messages
    const [showInfoAlert, setShowInfoAlert] = useState(false);
    const [infoMessage, setInfoMessage] = useState("");

    const activeTab = location.pathname.split('/').pop() || 'dashboard';

    const checkQueueStatus = useCallback(async () => {
        try {
            const res = await api.get('/admin/queue-status');
            const isActive = res.data.active_jobs > 0;
            
            // Deteksi penyelesaian tugas
            if (hasActiveTask && !isActive) {
                setShowSuccessAlert(true);
                setIsTaskAlertVisible(false);
                setTimeout(() => setShowSuccessAlert(false), 10000);
            }

            if (isActive && !hasActiveTask) {
                setIsTaskAlertVisible(true);
                setShowSuccessAlert(false);
            }

            setHasActiveTask(isActive);
            setActiveJobsCount(res.data.active_jobs);
        } catch (err) { console.error(err); }
    }, [hasActiveTask]);

    const showProcessInfo = (msg) => {
        setInfoMessage(msg);
        setShowInfoAlert(true);
        // Sembunyikan otomatis setelah 12 detik karena pesan biasanya panjang
        setTimeout(() => setShowInfoAlert(false), 12000);
    };

    useEffect(() => {
        checkQueueStatus();
        const interval = setInterval(checkQueueStatus, 15000);
        return () => clearInterval(interval);
    }, [checkQueueStatus]);

    const handleLogout = async () => {
        setLoggingOut(true);
        await logout();
        setLoggingOut(false);
        navigate('/login');
    };

    const askConfirmation = (action, config) => {
        setConfirmAction(() => action);
        setConfirmConfig(config);
        setIsConfirmOpen(true);
    };

    const handleCopy = (text, label = "Teks") => {
        navigator.clipboard.writeText(text);
        toast.success(
            <div className="text-left text-sm font-medium">
                {label} berhasil disalin!<br />
                Tersimpan di clipboard sistem.
            </div>, 
            {
                position: "top-center",
                autoClose: 2000,
            }
        );
    };

    return (
        <div className="flex h-screen bg-white text-zinc-900 font-sans antialiased overflow-hidden">
            <AdminSidebar 
                activeTab={activeTab === 'admin' ? 'dashboard' : activeTab} 
                setActiveTab={(tab) => navigate(tab === 'dashboard' ? '/admin' : `/admin/${tab}`)} 
                isCollapsed={isSidebarCollapsed} 
                setIsCollapsed={setIsSidebarCollapsed} 
                user={user} 
                loggingOut={loggingOut} 
                hasActiveTask={hasActiveTask}
                onLogout={() => askConfirmation(handleLogout, { title: 'Konfirmasi Keluar', message: 'Apakah Anda yakin ingin mengakhiri sesi ini? Sesi administrasi Anda akan segera ditutup untuk menjaga keamanan data.', type: 'danger', confirmText: 'Ya, Keluar Sesi' })}
                isMobileOpen={isMobileSidebarOpen}
                setIsMobileOpen={setIsMobileSidebarOpen}
            />
            
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative bg-[#F4F4F5]">
                <header className="md:hidden h-16 border-b border-zinc-200 px-4 flex items-center justify-between bg-white shrink-0 z-40">
                    <div className="flex items-center gap-3">
                        <img src="/LOGO HIMAKES.PNG" alt="Logo" className="w-8 h-8 object-contain" />
                        <span className="text-zinc-900 font-bold">Heco Admin</span>
                    </div>
                    <Button variant="outline" size="icon" onClick={() => setIsMobileSidebarOpen(true)}>
                        <Menu size={20} />
                    </Button>
                </header>

                <main className="flex-1 overflow-y-auto p-6 md:p-10 scroll-smooth">
                    <Outlet context={{ user, askConfirmation, hasActiveTask, activeJobsCount, showProcessInfo, handleCopy }} />
                </main>

                {/* Global Task Status Pills */}
                <div className="fixed bottom-4 inset-x-0 md:inset-x-auto md:right-4 z-[60] flex flex-col items-center md:items-end gap-3 select-none pointer-events-none px-4">
                    <AnimatePresence mode="popLayout">
                        {showInfoAlert && (
                            <motion.div 
                                initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}
                                className="pointer-events-auto w-full max-w-sm"
                            >
                                <div className="bg-zinc-900 text-white border border-zinc-800 shadow-2xl rounded-2xl p-5 flex items-start gap-4 overflow-hidden relative group">
                                    <button onClick={() => setShowInfoAlert(false)} className="absolute top-2 right-2 p-1 text-zinc-500 hover:text-white rounded-full transition-all cursor-pointer"><X size={14} /></button>
                                    <div className="h-10 w-10 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 border border-zinc-700 shrink-0"><Info size={20} /></div>
                                    <div className="flex-1 pr-2 text-left">
                                        <p className="text-[13px] font-bold text-white tracking-tight leading-none">Informasi Proses</p>
                                        <p className="text-[11px] text-zinc-400 font-medium mt-2 leading-relaxed">{infoMessage}</p>
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {hasActiveTask && isTaskAlertVisible && (
                            <motion.div 
                                initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}
                                className="pointer-events-auto w-full max-w-xs mx-auto md:mr-0"
                            >
                                <div className="bg-white/95 backdrop-blur-md border border-zinc-200 shadow-2xl rounded-2xl p-5 flex items-center gap-4 overflow-hidden relative group">
                                    <button onClick={() => setIsTaskAlertVisible(false)} className="absolute top-2 right-2 p-1 text-zinc-400 hover:text-zinc-900 rounded-full opacity-0 group-hover:opacity-100 transition-all cursor-pointer"><X size={14} /></button>
                                    <div className="h-10 w-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 border border-blue-100 shrink-0"><Loader2 size={20} className="animate-spin" /></div>
                                    <div className="flex-1 text-left">
                                        <p className="text-[13px] font-bold text-zinc-900 tracking-tight leading-none">Mengirim Laporan...</p>
                                        <p className="text-[11px] text-zinc-500 font-medium mt-2 leading-relaxed">{activeJobsCount} email tersisa di antrean.</p>
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {showSuccessAlert && (
                            <motion.div 
                                initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}
                                className="pointer-events-auto w-full max-w-xs mx-auto md:mr-0"
                            >
                                <div className="bg-white/95 backdrop-blur-md border border-emerald-100 shadow-2xl rounded-2xl p-5 flex items-center gap-4 overflow-hidden relative group">
                                    <button onClick={() => setShowSuccessAlert(false)} className="absolute top-2 right-2 p-1 text-zinc-400 hover:text-zinc-900 rounded-full opacity-0 group-hover:opacity-100 transition-all cursor-pointer"><X size={14} /></button>
                                    <div className="h-10 w-10 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600 border border-emerald-100 shrink-0"><CheckCheck size={20} /></div>
                                    <div className="flex-1 text-left">
                                        <p className="text-[13px] font-bold text-emerald-900 tracking-tight leading-none">Pengiriman Selesai</p>
                                        <p className="text-[11px] text-emerald-600/80 font-medium mt-2 leading-relaxed">Seluruh laporan telah berhasil dikirim.</p>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            <ConfirmModal 
                isOpen={isConfirmOpen} 
                onClose={() => setIsConfirmOpen(false)} 
                onConfirm={() => { setIsConfirmOpen(false); confirmAction(); }} 
                {...confirmConfig} 
            />
        </div>
    );
};

export default AdminLayout;

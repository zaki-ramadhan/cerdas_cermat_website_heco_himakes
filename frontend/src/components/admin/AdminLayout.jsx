import React, { useState, useEffect, useCallback } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router';
import { Menu, Loader2, Mail, X } from 'lucide-react';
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

    const activeTab = location.pathname.split('/').pop() || 'dashboard';

    const checkQueueStatus = useCallback(async () => {
        try {
            const res = await api.get('/admin/queue-status');
            const isActive = res.data.active_jobs > 0;
            if (isActive && !hasActiveTask) setIsTaskAlertVisible(true);
            setHasActiveTask(isActive);
            setActiveJobsCount(res.data.active_jobs);
        } catch (err) { console.error(err); }
    }, [hasActiveTask]);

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
                onLogout={() => askConfirmation(handleLogout, { title: 'Konfirmasi Keluar', message: 'Apakah Anda yakin ingin mengakhiri sesi ini? Sesi administrasi Anda akan segera ditutup untuk menjaga keamanan data.', type: 'warning', confirmText: 'Ya, Keluar Sesi' })}
            />
            
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative bg-[#F4F4F5]">
                <header className="md:hidden h-16 border-b border-zinc-200 px-4 flex items-center justify-between bg-white shrink-0 z-40">
                    <div className="flex items-center gap-3">
                        <img src="/LOGO HIMAKES.PNG" alt="Logo" className="w-8 h-8 object-contain" />
                        <span className="text-zinc-900 font-bold">Heco Admin</span>
                    </div>
                    <Button variant="outline" size="icon" onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}>
                        <Menu size={20} />
                    </Button>
                </header>

                <main className="flex-1 overflow-y-auto p-6 md:p-10 scroll-smooth">
                    <Outlet context={{ askConfirmation, hasActiveTask, activeJobsCount }} />
                </main>

                {/* Global Task Status Pill */}
                <AnimatePresence>
                    {hasActiveTask && isTaskAlertVisible && (
                        <motion.div 
                            initial={{ y: 20, opacity: 0 }} 
                            animate={{ y: 0, opacity: 1 }} 
                            exit={{ y: 20, opacity: 0 }} 
                            className="fixed bottom-2 right-4 z-[60] select-none"
                        >
                            <div className="bg-white/90 backdrop-blur-md border border-zinc-200 shadow-2xl rounded-2xl p-5 flex items-center gap-4 min-w-72 overflow-hidden relative group">
                                <button 
                                    onClick={() => setIsTaskAlertVisible(false)}
                                    className="absolute top-2 right-2 p-1 text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 rounded-full transition-all cursor-pointer opacity-0 group-hover:opacity-100"
                                >
                                    <X size={14} />
                                </button>
                                <div className="relative flex h-10 w-10 shrink-0 items-center justify-center">
                                    <div className="h-10 w-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 border border-blue-100">
                                        <Loader2 size={20} className="animate-spin" />
                                    </div>
                                </div>
                                <div className="flex-1">
                                    <p className="text-sm font-bold text-zinc-900 tracking-tight leading-none">Mengirim Laporan...</p>
                                    <p className="text-xs text-zinc-500 font-medium mt-2 leading-relaxed">
                                        {activeJobsCount} email tersisa di antrean server.
                                    </p>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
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

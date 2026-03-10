import React from 'react';
import {
    LayoutDashboard, Users, BookOpen, Key, Settings,
    Shapes, UserCheck, ChevronLeft, ChevronRight, ShieldAlert, Trophy, ClipboardList, X, User
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { cn } from '@/utils/utils';
import SidebarLink from './layout/sidebar/SidebarLink';
import SidebarSection from './layout/sidebar/SidebarSection';
import SidebarProfile from './layout/sidebar/SidebarProfile';

const AdminSidebar = ({ activeTab, setActiveTab, isCollapsed, setIsCollapsed, user, loggingOut, hasActiveTask, onLogout, isMobileOpen, setIsMobileOpen }) => {

    const handleMenuClick = (id) => {
        setActiveTab(id);
        if (setIsMobileOpen) setIsMobileOpen(false);
    };

    const shouldCollapse = isCollapsed && !isMobileOpen;

    const handleLogout = () => {
        onLogout();
        if (setIsMobileOpen) setIsMobileOpen(false);
    };

    return (
        <>
            <AnimatePresence>
                {isMobileOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setIsMobileOpen(false)}
                        className="fixed inset-0 bg-zinc-900/60 backdrop-blur-sm z-[100] md:hidden"
                    />
                )}
            </AnimatePresence>

            <aside className={cn(
                "fixed md:relative flex flex-col bg-white border-r border-zinc-200 transition-all duration-300 ease-in-out z-[101] h-screen shadow-2xl md:shadow-none",
                isMobileOpen ? "w-[280px] translate-x-0" : "-translate-x-full md:translate-x-0",
                !isMobileOpen && (isCollapsed ? "md:w-20" : "md:w-72")
            )}>
                <button onClick={() => setIsMobileOpen(false)} className="md:hidden absolute top-4 right-4 p-2 text-zinc-400 hover:text-zinc-900 transition-colors bg-zinc-50 rounded-full">
                    <X size={20} />
                </button>

                <button onClick={() => setIsCollapsed(!isCollapsed)} className="hidden md:flex absolute -right-4 top-10 bg-white border border-zinc-200 rounded-full w-8 h-8 items-center justify-center text-zinc-400 hover:text-zinc-900 hover:border-zinc-300 transition-all z-50 shadow-md active:scale-90">
                    {isCollapsed ? <ChevronRight size={18} strokeWidth={2.5} /> : <ChevronLeft size={18} strokeWidth={2.5} />}
                </button>

                <div className={cn("h-20 flex items-center border-b border-zinc-100 overflow-hidden whitespace-nowrap", shouldCollapse ? "justify-center px-0" : "px-6")}>
                    <button onClick={() => handleMenuClick('dashboard')} className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer active:scale-95 outline-none">
                        <img src="/LOGO HIMAKES.PNG" alt="Logo" className="w-8 h-8 object-contain shrink-0" />
                        <div className={cn("transition-opacity duration-300", shouldCollapse ? "opacity-0 w-0" : "opacity-100 text-left")}>
                            <h1 className="text-lg font-extrabold text-zinc-900 -mb-2">Heco</h1>
                            <span className="text-xs font-semibold text-blue-600">Admin Portal</span>
                        </div>
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto overflow-x-hidden p-3 space-y-1 sidebar-scrollbar">
                    <SidebarSection title="Menu Utama" collapsed={shouldCollapse}>
                        <SidebarLink hasActiveTask={hasActiveTask} collapsed={shouldCollapse} active={activeTab === 'dashboard'} label="Ringkasan" icon={LayoutDashboard} onClick={() => handleMenuClick('dashboard')} />
                        <SidebarLink hasActiveTask={hasActiveTask} collapsed={shouldCollapse} active={activeTab === 'participants'} label="Peserta" icon={Users} onClick={() => handleMenuClick('participants')} />
                        <SidebarLink hasActiveTask={false} collapsed={shouldCollapse} active={activeTab === 'results'} label="Hasil Ujian" icon={Trophy} onClick={() => handleMenuClick('results')} />
                        <SidebarLink hasActiveTask={hasActiveTask} collapsed={shouldCollapse} active={activeTab === 'violations'} label="Pelanggaran" icon={ShieldAlert} onClick={() => handleMenuClick('violations')} />
                        <SidebarLink hasActiveTask={hasActiveTask} collapsed={shouldCollapse} active={activeTab === 'questions'} label="Bank Soal" icon={BookOpen} onClick={() => handleMenuClick('questions')} />
                        <SidebarLink hasActiveTask={hasActiveTask} collapsed={shouldCollapse} active={activeTab === 'categories'} label="Kategori Soal" icon={Shapes} onClick={() => handleMenuClick('categories')} />
                        <SidebarLink hasActiveTask={hasActiveTask} collapsed={shouldCollapse} active={activeTab === 'access-codes'} label="Kode Akses" icon={Key} onClick={() => handleMenuClick('access-codes')} />
                    </SidebarSection>

                    <SidebarSection title="Akun" collapsed={shouldCollapse}>
                        <SidebarLink hasActiveTask={false} collapsed={shouldCollapse} active={activeTab === 'profile'} label="Profil Saya" icon={User} onClick={() => handleMenuClick('profile')} />
                    </SidebarSection>

                    {user?.role === 'super_admin' && (
                        <SidebarSection title="Sistem" collapsed={shouldCollapse}>
                            <SidebarLink hasActiveTask={false} collapsed={shouldCollapse} active={activeTab === 'settings'} label="Pengaturan" icon={Settings} onClick={() => handleMenuClick('settings')} />
                            <SidebarLink hasActiveTask={hasActiveTask} collapsed={shouldCollapse} active={activeTab === 'admins'} label="Kelola Admin" icon={Users} onClick={() => handleMenuClick('admins')} />
                            <SidebarLink hasActiveTask={false} collapsed={shouldCollapse} active={activeTab === 'audit-logs'} label="Audit Log" icon={ClipboardList} onClick={() => handleMenuClick('audit-logs')} />
                        </SidebarSection>
                    )}
                </div>

                <SidebarProfile 
                    user={user} 
                    collapsed={shouldCollapse} 
                    onLogout={handleLogout} 
                    loggingOut={loggingOut} 
                />
            </aside>
        </>
    );
};

export default AdminSidebar;
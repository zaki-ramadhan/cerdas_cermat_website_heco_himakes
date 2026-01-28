import React from 'react';
import { 
    LayoutDashboard, Users, BookOpen, Key, Settings,
    Shapes, UserCheck, LogOut, ChevronLeft, ChevronRight, ShieldAlert, Trophy, ClipboardList, X, User
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { cn } from '@/utils/utils';
import { Tooltip } from '@/components/ui';

const SidebarLink = ({ active, label, icon: Icon, onClick, collapsed, hasActiveTask }) => {
    // Hanya tampilkan loading jika ini adalah menu 'Peserta' atau 'Kode Akses'
    const isProcessingTarget = (label === 'Peserta' || label === 'Kode Akses') && hasActiveTask;

    const button = (
        <button 
            onClick={onClick} 
            className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-all relative overflow-hidden group", 
                active ? "bg-zinc-900 text-white shadow-sm" : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900", 
                collapsed && "justify-center px-0 py-3"
            )} 
        >
            <div className="relative flex items-center justify-center shrink-0">
                <Icon size={18} className={cn(active ? "text-zinc-300" : "text-zinc-400", collapsed && active && "text-white")} />
                {isProcessingTarget && collapsed && (
                    <div className="absolute -top-1.5 -right-1.5">
                        <div className="w-2.5 h-2.5 border-2 rounded-full animate-spin border-zinc-300 border-t-blue-500" />
                    </div>
                )}
            </div>
            {!collapsed && <span className="flex-1 text-left">{label}</span>}
            {!collapsed && isProcessingTarget && (
                <div className={cn(
                    "w-3.5 h-3.5 border-2 rounded-full animate-spin shrink-0",
                    active ? "border-white/20 border-t-white" : "border-zinc-200 border-t-blue-500"
                )} />
            )}
        </button>
    );

    if (collapsed) {
        return (
            <Tooltip content={label} side="right" triggerClassName="w-full" className="z-[100] ml-2">
                {button}
            </Tooltip>
        );
    }

    return button;
};

const AdminSidebar = ({ activeTab, setActiveTab, isCollapsed, setIsCollapsed, user, loggingOut, hasActiveTask, onLogout, isMobileOpen, setIsMobileOpen }) => {
    
    const handleMenuClick = (id) => {
        setActiveTab(id);
        if (setIsMobileOpen) setIsMobileOpen(false);
    };

    // Helper untuk menentukan apakah link harus collapsed
    // Di mobile (isMobileOpen=true), JANGAN PERNAH collapsed.
    const shouldCollapse = isCollapsed && !isMobileOpen;

    return (
        <>
            {/* Backdrop for Mobile */}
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
                {/* Close Button for Mobile */}
                <button 
                    onClick={() => setIsMobileOpen(false)}
                    className="md:hidden absolute top-4 right-4 p-2 text-zinc-400 hover:text-zinc-900 transition-colors bg-zinc-50 rounded-full"
                >
                    <X size={20} />
                </button>

                {/* Collapse Toggle for Desktop */}
                <button 
                    onClick={() => setIsCollapsed(!isCollapsed)} 
                    className="hidden md:flex absolute -right-4 top-10 bg-white border border-zinc-200 rounded-full w-8 h-8 items-center justify-center text-zinc-400 hover:text-zinc-900 hover:border-zinc-300 transition-all z-50 shadow-md active:scale-90"
                >
                    {isCollapsed ? <ChevronRight size={18} strokeWidth={2.5} /> : <ChevronLeft size={18} strokeWidth={2.5} />}
                </button>

                <div className={cn(
                    "h-20 flex items-center border-b border-zinc-100 overflow-hidden whitespace-nowrap", 
                    shouldCollapse ? "justify-center px-0" : "px-6"
                )}>
                    <button 
                        onClick={() => handleMenuClick('dashboard')}
                        className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer active:scale-95"
                    >
                        <img src="/LOGO HIMAKES.PNG" alt="Logo" className="w-8 h-8 object-contain shrink-0" />
                        <div className={cn(
                            "transition-opacity duration-300", 
                            shouldCollapse ? "opacity-0 w-0" : "opacity-100 text-left"
                        )}>
                            <h1 className="text-lg font-extrabold text-zinc-900 leading-none">Heco</h1>
                            <span className="text-xs font-semibold text-blue-600">Admin Portal</span>
                        </div>
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto overflow-x-hidden p-3 space-y-1 scrollbar-thin scrollbar-thumb-zinc-200 hover:scrollbar-thumb-zinc-300">
                    {!shouldCollapse && <div className="mb-2 px-3 text-sm font-bold text-zinc-400 uppercase tracking-normal">Menu Utama</div>}
                    
                    <SidebarLink hasActiveTask={hasActiveTask} collapsed={shouldCollapse} active={activeTab === 'dashboard'} label="Ringkasan" icon={LayoutDashboard} onClick={() => handleMenuClick('dashboard')} />
                    <SidebarLink hasActiveTask={hasActiveTask} collapsed={shouldCollapse} active={activeTab === 'participants'} label="Peserta" icon={Users} onClick={() => handleMenuClick('participants')} />
                    <SidebarLink hasActiveTask={false} collapsed={shouldCollapse} active={activeTab === 'results'} label="Hasil Ujian" icon={Trophy} onClick={() => handleMenuClick('results')} />
                    <SidebarLink hasActiveTask={hasActiveTask} collapsed={shouldCollapse} active={activeTab === 'violations'} label="Pelanggaran" icon={ShieldAlert} onClick={() => handleMenuClick('violations')} />
                    <SidebarLink hasActiveTask={hasActiveTask} collapsed={shouldCollapse} active={activeTab === 'questions'} label="Bank Soal" icon={BookOpen} onClick={() => handleMenuClick('questions')} />
                    <SidebarLink hasActiveTask={hasActiveTask} collapsed={shouldCollapse} active={activeTab === 'categories'} label="Kategori Soal" icon={Shapes} onClick={() => handleMenuClick('categories')} />
                    <SidebarLink hasActiveTask={hasActiveTask} collapsed={shouldCollapse} active={activeTab === 'access-codes'} label="Kode Akses" icon={Key} onClick={() => handleMenuClick('access-codes')} />
                    
                    {!shouldCollapse && <div className="mt-6 mb-2 px-3 text-sm font-bold text-zinc-400 uppercase tracking-normal">Akun</div>}
                    <div className={cn(shouldCollapse && "mt-4 pt-4 border-t border-zinc-100")}>
                        <SidebarLink hasActiveTask={false} collapsed={shouldCollapse} active={activeTab === 'profile'} label="Profil Saya" icon={User} onClick={() => handleMenuClick('profile')} />
                    </div>

                    {user?.role === 'super_admin' && (
                        <>
                            {!shouldCollapse && <div className="mt-6 mb-2 px-3 text-sm font-bold text-zinc-400 uppercase tracking-normal">Sistem</div>}
                            <div className={cn(shouldCollapse && "mt-4 pt-4 border-t border-zinc-100")}>
                                <SidebarLink hasActiveTask={false} collapsed={shouldCollapse} active={activeTab === 'settings'} label="Pengaturan" icon={Settings} onClick={() => handleMenuClick('settings')} />
                                <SidebarLink hasActiveTask={hasActiveTask} collapsed={shouldCollapse} active={activeTab === 'admins'} label="Kelola Admin" icon={Users} onClick={() => handleMenuClick('admins')} />
                                <SidebarLink hasActiveTask={false} collapsed={shouldCollapse} active={activeTab === 'audit-logs'} label="Audit Log" icon={ClipboardList} onClick={() => handleMenuClick('audit-logs')} />
                            </div>
                        </>
                    )}
                </div>

                <div className="p-3 border-t border-zinc-100 bg-zinc-50/50">
                    <div className={cn(
                        "flex transition-all duration-300", 
                        !shouldCollapse ? "bg-white border border-zinc-200 rounded-xl p-2.5 shadow-sm gap-3 items-center" : "flex-col items-center gap-4 justify-center"
                    )}>
                        <div className={cn(
                            "rounded-lg bg-zinc-900 flex items-center justify-center text-white font-black shrink-0 shadow-sm transition-all",
                            !shouldCollapse ? "w-9 h-9 text-xs" : "w-10 h-10 text-sm shadow-md"
                        )}>
                            {user?.name?.charAt(0)}
                        </div>
                        
                        <div className={cn(
                            "flex-1 min-w-0 transition-all duration-300",
                            shouldCollapse ? "hidden" : "block"
                        )}>
                            <p className="text-sm font-bold text-zinc-900 truncate leading-none">
                                {user?.name}
                            </p>
                            <p className="text-xs font-bold text-zinc-400 truncate mt-1.5 uppercase tracking-widest">
                                {user?.role?.replace('_', ' ')}
                            </p>
                        </div>

                        <div className={cn(shouldCollapse ? "w-full flex justify-center" : "flex items-center")}>
                            { shouldCollapse ? (
                                <Tooltip content="Keluar Sesi" side="right" triggerClassName="w-full">
                                    <button 
                                        onClick={() => {
                                            onLogout();
                                            if (setIsMobileOpen) setIsMobileOpen(false);
                                        }} 
                                        disabled={loggingOut}
                                        className="w-10 h-10 flex items-center justify-center text-zinc-400 hover:text-red-600 transition-all hover:bg-red-50 rounded-xl border border-zinc-200 hover:border-red-100 mx-auto disabled:opacity-50 cursor-pointer active:scale-95"
                                    >
                                        {loggingOut ? (
                                            <div className="w-[18px] h-[18px] border-2 border-zinc-300 border-t-red-600 rounded-full animate-spin" />
                                        ) : (
                                            <LogOut size={18} />
                                        )}
                                    </button>
                                </Tooltip>
                            ) : (
                                <button 
                                    onClick={() => {
                                        onLogout();
                                        if (setIsMobileOpen) setIsMobileOpen(false);
                                    }} 
                                    disabled={loggingOut}
                                    className="flex items-center gap-2 text-zinc-400 hover:text-red-600 transition-all px-2 py-1.5 hover:bg-red-50 rounded-lg disabled:opacity-50 cursor-pointer active:scale-95 border border-transparent hover:border-red-100"
                                >
                                    {loggingOut ? (
                                        <div className="w-[18px] h-[18px] border-2 border-zinc-300 border-t-red-600 rounded-full animate-spin" />
                                    ) : (
                                        <>
                                            <LogOut size={18} />
                                            <span className="text-[10px] font-black uppercase tracking-wider">Keluar</span>
                                        </>
                                    )}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </aside>
        </>
    );
};

export default AdminSidebar;

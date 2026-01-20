import React from 'react';
import { 
    LayoutDashboard, Users, BookOpen, Key, 
    Shapes, UserCheck, LogOut, ChevronLeft, ChevronRight, ShieldAlert, Trophy, ClipboardList
} from 'lucide-react';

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

const AdminSidebar = ({ 
    activeTab, 
    setActiveTab, 
    isCollapsed, 
    setIsCollapsed, 
    user, 
    loggingOut = false,
    onLogout,
    hasActiveTask = false 
}) => {
    return (
        <aside className={cn(
            "hidden md:flex flex-col bg-white border-r border-zinc-200 shrink-0 z-50 transition-all duration-300 ease-in-out relative", 
            isCollapsed ? "w-20" : "w-64"
        )}>
            <button 
                onClick={() => setIsCollapsed(!isCollapsed)} 
                className="absolute -right-4 top-10 bg-white border border-zinc-200 rounded-full w-8 h-8 flex items-center justify-center text-zinc-400 hover:text-zinc-900 hover:border-zinc-300 transition-all z-50 shadow-md active:scale-90"
            >
                {isCollapsed ? <ChevronRight size={18} strokeWidth={2.5} /> : <ChevronLeft size={18} strokeWidth={2.5} />}
            </button>

            <div className={cn("h-20 flex items-center border-b border-zinc-100 overflow-hidden whitespace-nowrap", isCollapsed ? "justify-center px-0" : "px-6")}>
                <div className="flex items-center gap-3">
                    <img src="/LOGO HIMAKES.PNG" alt="Logo" className="w-8 h-8 object-contain shrink-0" />
                    <div className={cn("transition-opacity duration-300", isCollapsed ? "opacity-0 w-0" : "opacity-100")}>
                        <h1 className="text-lg font-extrabold text-zinc-900 leading-none">Heco</h1>
                        <span className="text-xs font-semibold text-blue-600">Admin Portal</span>
                    </div>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto overflow-x-hidden p-3 space-y-1">
                {!isCollapsed && <div className="mb-2 px-3 text-xs font-bold text-zinc-400 uppercase tracking-normal">Menu Utama</div>}
                <SidebarLink hasActiveTask={hasActiveTask} collapsed={isCollapsed} active={activeTab === 'dashboard'} label="Ringkasan" icon={LayoutDashboard} onClick={() => setActiveTab('dashboard')} />
                <SidebarLink hasActiveTask={hasActiveTask} collapsed={isCollapsed} active={activeTab === 'participants'} label="Peserta" icon={Users} onClick={() => setActiveTab('participants')} />
                <SidebarLink hasActiveTask={false} collapsed={isCollapsed} active={activeTab === 'results'} label="Hasil Ujian" icon={Trophy} onClick={() => setActiveTab('results')} />
                <SidebarLink hasActiveTask={hasActiveTask} collapsed={isCollapsed} active={activeTab === 'violations'} label="Pelanggaran" icon={ShieldAlert} onClick={() => setActiveTab('violations')} />
                <SidebarLink hasActiveTask={hasActiveTask} collapsed={isCollapsed} active={activeTab === 'questions'} label="Bank Soal" icon={BookOpen} onClick={() => setActiveTab('questions')} />
                <SidebarLink hasActiveTask={hasActiveTask} collapsed={isCollapsed} active={activeTab === 'categories'} label="Kategori Soal" icon={Shapes} onClick={() => setActiveTab('categories')} />
                <SidebarLink hasActiveTask={hasActiveTask} collapsed={isCollapsed} active={activeTab === 'access-codes'} label="Kode Akses" icon={Key} onClick={() => setActiveTab('access-codes')} />
                
                {user?.role === 'super_admin' && (
                    <>
                        {!isCollapsed && <div className="mt-6 mb-2 px-3 text-xs font-bold text-zinc-400 uppercase tracking-normal">Sistem</div>}
                        <div className={cn(isCollapsed && "mt-4 pt-4 border-t border-zinc-100")}>
                            <SidebarLink hasActiveTask={hasActiveTask} collapsed={isCollapsed} active={activeTab === 'admins'} label="Kelola Admin" icon={UserCheck} onClick={() => setActiveTab('admins')} />
                            <SidebarLink hasActiveTask={false} collapsed={isCollapsed} active={activeTab === 'audit-logs'} label="Audit Log" icon={ClipboardList} onClick={() => setActiveTab('audit-logs')} />
                        </div>
                    </>
                )}
            </div>

            <div className="p-3 border-t border-zinc-100 bg-zinc-50/50">
                <div className={cn(
                    "flex items-center transition-all", 
                    isCollapsed ? "justify-center" : "bg-white border border-zinc-200 rounded-xl p-2 shadow-sm gap-3"
                )}>
                    <div className="w-8 h-8 rounded-lg bg-blue-600 overflow-hidden border border-blue-700 shrink-0 shadow-sm flex items-center justify-center">
                        {user?.avatar ? (
                            <img 
                                src={user?.avatar} 
                                className="w-full h-full object-cover" 
                                alt="User" 
                            />
                        ) : (
                            <span className="text-white text-xs font-black uppercase">
                                {user?.name?.charAt(0)}
                            </span>
                        )}
                    </div>
                    
                    {!isCollapsed && (
                        <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-zinc-900 truncate leading-none">
                                {user?.name}
                            </p>
                            <p className="text-xs font-medium text-zinc-400 truncate mt-1 uppercase tracking-tight">
                                {user?.role?.replace('_', ' ')}
                            </p>
                        </div>
                    )}

                    {!isCollapsed && (
                        <button 
                            onClick={onLogout} 
                            disabled={loggingOut}
                            className="text-zinc-400 hover:text-red-600 transition-colors p-1 hover:bg-red-50 rounded-md disabled:opacity-50 cursor-pointer active:scale-95"
                            title="Keluar"
                        >
                            {loggingOut ? (
                                <div className="w-[18px] h-[18px] border-2 border-zinc-300 border-t-red-600 rounded-full animate-spin" />
                            ) : (
                                <LogOut size={18} />
                            )}
                        </button>
                    )}
                </div>

                {isCollapsed && (
                    <Tooltip content="Keluar" side="right" triggerClassName="w-full" className="z-[100] ml-2">
                        <button 
                            onClick={onLogout} 
                            disabled={loggingOut}
                            className="w-8 h-8 mt-3 flex items-center justify-center text-zinc-400 hover:text-red-600 transition-colors hover:bg-red-50 rounded-lg border border-transparent hover:border-red-100 mx-auto disabled:opacity-50 cursor-pointer active:scale-95"
                        >
                            {loggingOut ? (
                                <div className="w-[18px] h-[18px] border-2 border-zinc-300 border-t-red-600 rounded-full animate-spin" />
                            ) : (
                                <LogOut size={18} />
                            )}
                        </button>
                    </Tooltip>
                )}
            </div>


        </aside>
    );
};

export default AdminSidebar;

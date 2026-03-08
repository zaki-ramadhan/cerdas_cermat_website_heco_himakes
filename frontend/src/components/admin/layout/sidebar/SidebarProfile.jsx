import React from 'react';
import { LogOut } from 'lucide-react';
import { cn } from '@/utils/utils';
import { Tooltip } from '@/components/ui';

const SidebarProfile = ({ user, collapsed, onLogout, loggingOut }) => {
    return (
        <div className="p-3 border-t border-zinc-100 bg-zinc-50/50">
            <div className={cn(
                "flex transition-all duration-300",
                !collapsed ? "bg-white border border-zinc-200 rounded-xl p-2.5 shadow-sm gap-3 items-center" : "flex-col items-center gap-4 justify-center"
            )}>
                <div className={cn(
                    "rounded-lg bg-zinc-900 flex items-center justify-center text-white font-black shrink-0 shadow-sm transition-all",
                    !collapsed ? "w-9 h-9 text-xs" : "w-10 h-10 text-sm shadow-md"
                )}>
                    {user?.name?.charAt(0)}
                </div>

                {!collapsed && (
                    <div className="flex-1 min-w-0 transition-all duration-300">
                        <p className="text-[13px] font-bold text-zinc-900 truncate leading-tight">
                            {user?.name}
                        </p>
                        <p className="text-[10px] font-bold text-zinc-400 truncate mt-0.5 uppercase tracking-tight">
                            {user?.role?.replace('_', ' ')}
                        </p>
                    </div>
                )}

                <div className="flex items-center">
                    <Tooltip content="Keluar Sesi" side="right" className="ml-2">
                        <button
                            onClick={onLogout}
                            disabled={loggingOut}
                            className={cn(
                                "flex items-center justify-center transition-all disabled:opacity-50 cursor-pointer active:scale-90",
                                !collapsed
                                    ? "w-8 h-8 rounded-full bg-red-50 text-red-600 hover:bg-red-600 hover:text-white border border-red-100"
                                    : "w-10 h-10 rounded-xl bg-red-50 text-red-600 hover:bg-red-600 hover:text-white border border-red-100"
                            )}
                        >
                            {loggingOut ? (
                                <div className="w-[14px] h-[14px] border-2 border-current border-t-transparent rounded-full animate-spin" />
                            ) : (
                                <LogOut size={collapsed ? 18 : 14} />
                            )}
                        </button>
                    </Tooltip>
                </div>
            </div>
        </div>
    );
};

export default SidebarProfile;
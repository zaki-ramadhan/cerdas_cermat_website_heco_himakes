import React from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/utils/utils';
import { Tooltip } from '@/components/ui';

const SidebarLink = ({ active, label, icon: Icon, onClick, collapsed, hasActiveTask }) => {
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
            {!collapsed && !isProcessingTarget && (
                <ChevronRight
                    size={14}
                    className="opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-zinc-400"
                />
            )}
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

export default SidebarLink;
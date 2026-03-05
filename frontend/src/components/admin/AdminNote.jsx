import React from 'react';
import { Info } from 'lucide-react';
import { cn } from '@/utils/utils';

/**
 * Komponen reusable untuk catatan/informasi penting di dashboard admin.
 */
const AdminNote = ({ 
    title, 
    icon: Icon = Info, 
    variant = 'zinc', 
    badge, 
    children, 
    className 
}) => {
    const variants = {
        amber: {
            container: "bg-amber-50/50 border-amber-200",
            iconBg: "bg-amber-100/50 border-amber-200",
            iconColor: "text-amber-700",
            title: "text-amber-900",
            badge: "bg-amber-200 text-amber-800",
            content: "text-amber-800/80"
        },
        blue: {
            container: "bg-blue-50/50 border-blue-200",
            iconBg: "bg-blue-100/50 border-blue-200",
            iconColor: "text-blue-700",
            title: "text-blue-900",
            badge: "bg-blue-200 text-blue-800",
            content: "text-blue-800/80"
        },
        zinc: {
            container: "bg-zinc-50 border-zinc-200",
            iconBg: "bg-white border-zinc-200",
            iconColor: "text-zinc-600",
            title: "text-zinc-800",
            badge: "bg-zinc-200 text-zinc-700",
            content: "text-zinc-500"
        }
    };

    const style = variants[variant] || variants.zinc;

    return (
        <div className={cn("border rounded-xl p-4 flex items-start gap-3 mt-2", style.container, className)}>
            <div className={cn("p-2 rounded-lg border shrink-0", style.iconBg)}>
                <Icon size={16} className={style.iconColor} />
            </div>
            <div className="space-y-1 flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                    {title && <p className={cn("text-sm font-bold tracking-tight", style.title)}>{title}</p>}
                    {badge && (
                        <span className={cn("px-1.5 py-0.5 text-[10px] rounded uppercase font-bold", style.badge)}>
                            {badge}
                        </span>
                    )}
                </div>
                <div className={cn("text-xs leading-relaxed font-medium", style.content)}>
                    {children}
                </div>
            </div>
        </div>
    );
};

export default AdminNote;

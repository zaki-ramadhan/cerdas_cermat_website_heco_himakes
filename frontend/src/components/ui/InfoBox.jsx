import React from 'react';
import { cn } from '@/utils/utils';

export const InfoBox = ({ icon: Icon, title, children, variant = 'blue', className }) => {
    const variants = {
        blue: "bg-blue-50/50 border-blue-100 text-blue-700",
        amber: "bg-amber-50 border-amber-100 text-amber-700",
        slate: "bg-slate-50 border-slate-100 text-slate-700",
    };

    const iconBg = {
        blue: "bg-blue-100 text-blue-600",
        amber: "bg-amber-100 text-amber-600",
        slate: "bg-white text-slate-500 border-slate-200",
    };

    return (
        <div className={cn("p-4 rounded-xl border flex items-start gap-4 transition-all", variants[variant], className)}>
            {Icon && (
                <div className={cn("mt-0.5 p-1.5 rounded-lg shadow-sm flex-shrink-0 border", iconBg[variant])}>
                    <Icon className="w-4 h-4" />
                </div>
            )}
            <div className="space-y-1">
                {title && <p className="text-sm font-bold tracking-tight">{title}</p>}
                <div className={cn("text-xs md:text-[13px] leading-relaxed font-medium opacity-90")}>
                    {children}
                </div>
            </div>
        </div>
    );
};

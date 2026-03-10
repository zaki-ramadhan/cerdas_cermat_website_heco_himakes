import React from 'react';
import { cn } from '@/utils/utils';

export const Badge = ({ children, variant = 'default', className }) => {
    const variants = {
        default: "bg-zinc-950 text-white",
        secondary: "bg-zinc-100 text-zinc-950",
        destructive: "bg-red-500 text-white",
        outline: "text-zinc-950 border border-zinc-200",
        success: "bg-green-100 text-green-700 border border-green-200",
        warning: "bg-amber-100 text-amber-700 border border-amber-200",
    };

    return (
        <div className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors focus:outline-none", variants[variant], className)}>
            {children}
        </div>
    );
};

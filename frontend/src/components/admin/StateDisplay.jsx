import React from 'react';
import { Filter, AlertCircle, Plus, SearchX, Loader2 } from "lucide-react";
import { cn } from "@/utils/utils";
import { Button } from "@/components/ui";

/**
 * Komponen standar untuk menampilkan State UI (Kosong, Error, Loading, Tidak Ketemu)
 */
const StateDisplay = ({
    variant = 'zinc', // zinc, red, amber, blue
    icon: CustomIcon,
    title,
    description,
    action, // Slot untuk tombol CTA
    className,
    type = 'empty', // empty, error, search, loading
    size = 'md', // sm (untuk dropdown), md (standar), lg (full page)
}) => {
    
    // Default config berdasarkan type
    const configs = {
        empty: {
            icon: Filter,
            color: "text-zinc-300",
            bgColor: "bg-zinc-50",
            borderColor: "border-zinc-100"
        },
        error: {
            icon: AlertCircle,
            color: "text-red-500",
            bgColor: "bg-red-50",
            borderColor: "border-red-100"
        },
        search: {
            icon: SearchX,
            color: "text-amber-500",
            bgColor: "bg-amber-50",
            borderColor: "border-amber-100"
        },
        loading: {
            icon: Loader2,
            color: "text-blue-600",
            bgColor: "bg-blue-50",
            borderColor: "border-blue-100"
        }
    };

    const config = configs[type] || configs.empty;
    const Icon = CustomIcon || config.icon;

    const sizeClasses = {
        sm: { container: "py-12 px-4", icon: 20, title: "text-sm", desc: "text-xs" },
        md: { container: "py-24 px-8", icon: 24, title: "text-base", desc: "text-sm" },
        lg: { container: "py-32 px-16", icon: 32, title: "text-lg", desc: "text-sm" }
    };

    const s = sizeClasses[size];

    return (
        <div className={cn(
            "flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-150",
            s.container,
            className
        )}>
            <div className={cn(
                "rounded-full flex items-center justify-center border mb-4",
                config.bgColor,
                config.borderColor,
                size === 'sm' ? "w-10 h-10" : size === 'lg' ? "w-16 h-16" : "w-12 h-12"
            )}>
                <Icon 
                    size={s.icon} 
                    className={cn(config.color, type === 'loading' && "animate-spin")} 
                />
            </div>
            
            {title && (
                <h3 className={cn("font-bold text-zinc-900 tracking-tight", s.title)}>
                    {title}
                </h3>
            )}
            
            {description && (
                <p className={cn("text-zinc-500 mt-1 max-w-xs mx-auto leading-relaxed", s.desc)}>
                    {description}
                </p>
            )}

            {action && (
                <div className="mt-6">
                    {action}
                </div>
            )}
        </div>
    );
};

export default StateDisplay;

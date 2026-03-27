import React from 'react';
import { cn } from '@/utils/utils';

export const Button = ({ children, className, variant = 'primary', size = 'default', disabled, ...props }) => {
    const variants = {
        primary: "bg-blue-600 text-white enabled:hover:bg-blue-700 shadow-sm border border-transparent",
        blue: "bg-blue-600 text-white enabled:hover:bg-blue-700 shadow-sm border border-transparent",
        secondary: "bg-white text-zinc-950 border border-zinc-200 enabled:hover:bg-zinc-50 shadow-sm",
        danger: "bg-red-600 text-white enabled:hover:bg-red-700 shadow-sm",
        dark: "bg-zinc-950 text-white enabled:hover:bg-zinc-900 shadow-sm border border-transparent",
        ghost: "enabled:hover:bg-zinc-100 text-zinc-600",
        outline: "border-2 border-zinc-200 enabled:hover:border-zinc-300 text-zinc-700 bg-transparent"
    };

    const sizes = {
        sm: "h-8 px-4 text-xs",
        default: "h-11 px-6 py-2 text-sm font-semibold tracking-tight",
        lg: "h-13 px-10 text-base font-bold tracking-tight",
        icon: "h-10 w-10 p-2"
    };

    return (
        <button
            disabled={disabled}
            className={cn(
                "inline-flex items-center justify-center rounded-md font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 disabled:cursor-not-allowed disabled:opacity-50 enabled:cursor-pointer enabled:active:scale-[0.98]",
                variants[variant],
                sizes[size],
                className
            )}
            {...props}
        >
            {children}
        </button>
    );
};

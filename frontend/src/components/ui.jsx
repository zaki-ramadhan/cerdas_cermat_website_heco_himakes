import React from 'react';
import { cn } from '../utils/utils';
import { motion } from 'framer-motion';

// --- Card Component ---
export const Card = ({ children, className }) => (
    <div className={cn("bg-white rounded-xl border border-zinc-200 shadow-sm", className)}>
        {children}
    </div>
);

export const CardHeader = ({ children, className }) => (
    <div className={cn("px-6 py-4 border-b border-zinc-100", className)}>
        {children}
    </div>
);

export const CardContent = ({ children, className }) => (
    <div className={cn("p-6", className)}>
        {children}
    </div>
);

export const CardFooter = ({ children, className }) => (
    <div className={cn("px-6 py-4 bg-zinc-50 rounded-b-xl border-t border-zinc-100 flex items-center", className)}>
        {children}
    </div>
);

// --- Button Component ---
export const Button = ({ children, className, variant = 'primary', size = 'default', disabled, ...props }) => {
    const variants = {
        primary: "bg-zinc-950 text-white hover:bg-zinc-900 shadow-sm",
        secondary: "bg-white text-zinc-950 border border-zinc-200 hover:bg-zinc-50 shadow-sm",
        danger: "bg-red-600 text-white hover:bg-red-700 shadow-sm",
        ghost: "hover:bg-zinc-100 text-zinc-600",
        outline: "border-2 border-zinc-200 hover:border-zinc-300 text-zinc-700 bg-transparent"
    };

    const sizes = {
        sm: "h-8 px-3 text-xs",
        default: "h-10 px-4 py-2 text-sm",
        lg: "h-12 px-8 text-base",
        icon: "h-10 w-10 p-2"
    };

    return (
        <button 
            disabled={disabled}
            className={cn(
                "inline-flex items-center justify-center rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 disabled:pointer-events-none disabled:opacity-50",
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

// --- Input Component ---
export const Input = ({ className, ...props }) => (
    <input
        className={cn(
            "flex h-10 w-full rounded-md border border-zinc-200 bg-transparent px-3 py-2 text-sm placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
            className
        )}
        {...props}
    />
);

// --- Label Component ---
export const Label = ({ children, className, ...props }) => (
    <label className={cn("text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 mb-2 block text-zinc-700", className)} {...props}>
        {children}
    </label>
);

// --- Badge Component ---
export const Badge = ({ children, variant = 'default', className }) => {
    const variants = {
        default: "bg-zinc-950 text-white hover:bg-zinc-900",
        secondary: "bg-zinc-100 text-zinc-950 hover:bg-zinc-200/80",
        destructive: "bg-red-500 text-white hover:bg-red-600",
        outline: "text-zinc-950 border border-zinc-200",
        success: "bg-green-100 text-green-700 border border-green-200",
        warning: "bg-amber-100 text-amber-700 border border-amber-200",
    };

    return (
        <div className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2", variants[variant], className)}>
            {children}
        </div>
    );
};
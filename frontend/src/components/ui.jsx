import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import { cn } from '@/utils/utils';

export const HeaderDropdown = ({ trigger, children, className, align = 'right' }) => {
    const [isOpen, setIsOpen] = React.useState(false);
    const containerRef = React.useRef(null);

    React.useEffect(() => {
        const handleClickOutside = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) setIsOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <div className="relative" ref={containerRef}>
            <div onClick={() => setIsOpen(!isOpen)}>
                {trigger(isOpen)}
            </div>
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className={cn(
                            "absolute top-full mt-2 bg-white border border-zinc-200 shadow-xl rounded-2xl overflow-hidden z-50",
                            align === 'right' ? "right-0 origin-top-right" : "left-0 origin-top-left",
                            className
                        )}
                    >
                        {typeof children === 'function' ? children(() => setIsOpen(false)) : children}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export const Card = ({ children, className, ...props }) => (
    <div className={cn("bg-white rounded-xl border border-zinc-200 shadow-sm", className)} {...props}>
        {children}
    </div>
);

export const CardHeader = ({ children, className, ...props }) => (
    <div className={cn("px-6 py-4 border-b border-zinc-100", className)} {...props}>
        {children}
    </div>
);

export const CardContent = ({ children, className, ...props }) => (
    <div className={cn("p-6", className)} {...props}>
        {children}
    </div>
);

export const CardFooter = ({ children, className, ...props }) => (
    <div className={cn("px-6 py-4 bg-zinc-50 rounded-b-xl border-t border-zinc-100 flex items-center", className)} {...props}>
        {children}
    </div>
);

export const Button = ({ children, className, variant = 'primary', size = 'default', disabled, ...props }) => {
    const variants = {
        primary: "bg-blue-600 text-white enabled:hover:bg-blue-700 shadow-sm border border-transparent",
        blue: "bg-blue-600 text-white enabled:hover:bg-blue-700 shadow-sm border border-transparent",
        secondary: "bg-white text-zinc-950 border border-zinc-200 enabled:hover:bg-zinc-50 shadow-sm",
        danger: "bg-red-600 text-white enabled:hover:bg-red-700 shadow-sm",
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

export const Input = ({ className, ...props }) => (
    <input
        className={cn(
            "flex h-10 w-full rounded-md border border-zinc-200 bg-transparent px-3 py-2 text-sm placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
            className
        )}
        {...props}
    />
);

export const Label = ({ children, className, ...props }) => (
    <label className={cn("text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 mb-2 block text-zinc-700", className)} {...props}>
        {children}
    </label>
);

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

export const SegmentedControl = ({ options, value, onChange, className }) => (
    <div className={cn("inline-flex bg-zinc-100/80 p-1 rounded-full border border-zinc-200 shadow-inner relative items-center w-fit", className)}>
        {options.map((opt) => {
            const isActive = value === opt.v;
            return (
                <button
                    key={opt.v}
                    onClick={() => onChange(opt.v)}
                    className={cn(
                        "relative flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-300 ease-in-out cursor-pointer z-10",
                        isActive ? "text-white" : "text-zinc-500 hover:text-zinc-700"
                    )}
                >
                    {isActive && (
                        <motion.div
                            layoutId="segmented-control-active"
                            className="absolute inset-0 bg-zinc-900 rounded-full shadow-lg z-0"
                            transition={{ type: "spring", bounce: 0.15, duration: 0.5 }}
                        />
                    )}
                    <span className="relative z-10 flex items-center gap-2 whitespace-nowrap">
                        <span className={cn("transition-transform duration-300", isActive && "scale-110")}>
                            {opt.icon}
                        </span>
                        <span className="hidden md:inline-block">
                            {opt.l}
                        </span>
                    </span>
                </button>
            );
        })}
    </div>
);

export { Tooltip } from './Tooltip';
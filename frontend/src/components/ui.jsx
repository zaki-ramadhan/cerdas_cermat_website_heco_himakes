import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';

import { cn } from '@/utils/utils';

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
        primary: "bg-zinc-950 text-white enabled:hover:bg-zinc-900 shadow-sm",
        blue: "bg-blue-600 text-white enabled:hover:bg-blue-700 shadow-sm border border-transparent",
        secondary: "bg-white text-zinc-950 border border-zinc-200 enabled:hover:bg-zinc-50 shadow-sm",
        danger: "bg-red-600 text-white enabled:hover:bg-red-700 shadow-sm",
        ghost: "enabled:hover:bg-zinc-100 text-zinc-600",
        outline: "border-2 border-zinc-200 enabled:hover:border-zinc-300 text-zinc-700 bg-transparent"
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
                "inline-flex items-center justify-center rounded-md font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 disabled:pointer-events-auto disabled:opacity-50 enabled:cursor-pointer enabled:active:scale-[0.98]",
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

export const Tooltip = ({ content, children, className, triggerClassName, side = 'top', disabled = false }) => {
    const [isVisible, setIsVisible] = useState(false);
    const [coords, setCoords] = useState({ top: 0, left: 0 });
    const triggerRef = useRef(null);

    // Disable tooltip on touch devices
    const isTouchDevice = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);

    const updatePosition = () => {
        if (triggerRef.current) {
            const rect = triggerRef.current.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;

            let top = 0;
            let left = 0;
            const offset = 10; // Base offset

            if (side === 'top') {
                 top = rect.top + window.scrollY - offset;
                 left = centerX + window.scrollX;
            } else if (side === 'bottom') {
                 top = rect.bottom + window.scrollY + offset;
                 left = centerX + window.scrollX;
            } else if (side === 'left') {
                top = centerY + window.scrollY;
                left = rect.left + window.scrollX - offset;
            } else if (side === 'right') {
                top = centerY + window.scrollY;
                left = rect.right + window.scrollX + offset;
            }

            setCoords({ top, left });
        }
    };

    const handleMouseEnter = () => {
        if (isTouchDevice || disabled) return;
        updatePosition();
        setIsVisible(true);
    };

    const handleToggle = (e) => {
        if (!isTouchDevice || disabled) return;

        e.preventDefault();
        e.stopPropagation();

        updatePosition();
        setIsVisible(!isVisible);
    };

    useEffect(() => {
        const handleClickOutside = () => {
            if (isVisible && isTouchDevice) setIsVisible(false);
        };
        window.addEventListener('click', handleClickOutside);
        return () => window.removeEventListener('click', handleClickOutside);
    }, [isVisible, isTouchDevice]);

    useEffect(() => {
        const handleScroll = () => {
            if (isVisible) setIsVisible(false);
        };

        if (isVisible) {
            window.addEventListener('scroll', handleScroll, { capture: true });
        }
        return () => window.removeEventListener('scroll', handleScroll, { capture: true });
    }, [isVisible]);

    // Fully define transforms in variants to avoid conflicts
    const getInitial = () => {
        switch(side) {
            case 'top': return { opacity: 0, x: '-50%', y: '-90%', scale: 0.95 }; // y: -90% (lower than -100%)
            case 'bottom': return { opacity: 0, x: '-50%', y: '10%', scale: 0.95 };
            case 'left': return { opacity: 0, x: '-90%', y: '-50%', scale: 0.95 };
            case 'right': return { opacity: 0, x: '10%', y: '-50%', scale: 0.95 };
            default: return {};
        }
    };

    const getAnimate = () => {
        switch(side) {
            case 'top': return { opacity: 1, x: '-50%', y: '-100%', scale: 1 }; // Final: shifted up by 100% height
            case 'bottom': return { opacity: 1, x: '-50%', y: '0%', scale: 1 };
            case 'left': return { opacity: 1, x: '-100%', y: '-50%', scale: 1 };
            case 'right': return { opacity: 1, x: '0%', y: '-50%', scale: 1 };
            default: return {};
        }
    };

    const getExit = () => {
         switch(side) {
            case 'top': return { opacity: 0, x: '-50%', y: '-90%', scale: 0.95 };
            case 'bottom': return { opacity: 0, x: '-50%', y: '10%', scale: 0.95 };
            case 'left': return { opacity: 0, x: '-90%', y: '-50%', scale: 0.95 };
            case 'right': return { opacity: 0, x: '10%', y: '-50%', scale: 0.95 };
            default: return {};
        }
    };

    return (
        <>
            <div
                ref={triggerRef}
                className={cn("relative inline-flex items-center", triggerClassName)}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={() => setIsVisible(false)}
                onFocus={handleMouseEnter}
                onBlur={() => setIsVisible(false)}
                onClick={handleToggle}
            >
                {children}
            </div>
            {createPortal(
                <AnimatePresence>
                    {isVisible && (
                        <motion.div
                            initial={getInitial()}
                            animate={getAnimate()}
                            exit={getExit()}
                            transition={{ duration: 0.15, ease: "easeOut" }}
                            style={{
                                top: coords.top,
                                left: coords.left,
                                position: 'absolute',
                                // REMOVED transform from style to let Framer handle it
                                zIndex: 9999
                            }}
                            className={cn(
                                "px-3 py-1.5 pointer-events-none",
                                "bg-zinc-900 text-white text-xs font-medium leading-relaxed rounded-lg shadow-xl",
                                "max-w-64 whitespace-normal text-center break-all",
                                className
                            )}
                        >
                            {content}
                            <div className={cn(
                                "absolute border-4 border-transparent",
                                side === 'top' && "top-full left-1/2 -translate-x-1/2 border-t-zinc-900 -mt-px",
                                side === 'bottom' && "bottom-full left-1/2 -translate-x-1/2 border-b-zinc-900 -mb-px",
                                side === 'left' && "left-full top-1/2 -translate-y-1/2 border-l-zinc-900 -ml-px",
                                side === 'right' && "right-full top-1/2 -translate-y-1/2 border-r-zinc-900 -mr-px"
                            )} />
                        </motion.div>
                    )}
                </AnimatePresence>,
                document.body
            )}
        </>
    );
};

export const SegmentedControl = ({ options, value, onChange, className }) => (
    <div className={cn("flex bg-zinc-100 p-1 rounded-xl w-fit relative", className)}>
        {options.map((opt) => {
            const isActive = value === opt.v;
            return (
                <button
                    key={opt.v}
                    onClick={() => onChange(opt.v)}
                    className={cn(
                        "relative flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer z-10",
                        isActive ? "text-zinc-900" : "text-zinc-500 hover:text-zinc-700"
                    )}
                >
                    {isActive && (
                        <motion.div
                            layoutId="segmented-control-active"
                            className="absolute inset-0 bg-white rounded-lg shadow-sm z-0"
                            transition={{ type: "spring", bounce: 0.15, duration: 0.5 }}
                        />
                    )}
                    <span className="relative z-10 flex items-center gap-2 pointer-events-none">
                        {opt.icon} {opt.l}
                    </span>
                </button>
            );
        })}
    </div>
);
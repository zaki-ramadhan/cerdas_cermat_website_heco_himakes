import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/utils/utils';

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

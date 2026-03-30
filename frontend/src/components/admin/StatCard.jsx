import React from 'react';
import { ArrowUpRight, HelpCircle, Loader2 } from 'lucide-react';

import { Card, Tooltip } from '@/components/ui';
import { cn } from '@/utils/utils';

const StatCard = ({ label, value, icon: Icon, color, suffix = "", onClick, info, loading = false, error = false }) => {
    const colorMap = {
        blue: "text-blue-600 bg-blue-50 border-blue-100",
        green: "text-green-600 bg-green-50 border-green-100",
        amber: "text-amber-600 bg-amber-50 border-amber-100",
        red: "text-red-600 bg-red-50 border-red-100",
        indigo: "text-indigo-600 bg-indigo-50 border-indigo-100",
        zinc: "text-zinc-600 bg-zinc-50 border-zinc-100",
        cyan: "text-cyan-600 bg-cyan-50 border-cyan-100",
        slate: "text-slate-600 bg-slate-50 border-slate-100",
        purple: "text-purple-600 bg-purple-50 border-purple-100",
        pink: "text-pink-600 bg-pink-50 border-pink-100",
        orange: "text-orange-600 bg-orange-50 border-orange-100",
        teal: "text-teal-600 bg-teal-50 border-teal-100"
    };

    const activeColorClass = colorMap[color] || colorMap['blue'];

    return (
        <Card
            onClick={onClick}
            onKeyDown={(e) => {
                if (onClick && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    onClick();
                }
            }}
            tabIndex={onClick ? 0 : -1}
            role={onClick ? "button" : undefined}
            aria-label={onClick ? `Buka halaman ${label}` : undefined}
            className={cn(
                "shadow-sm border-zinc-200/80 rounded-xl bg-white p-4 md:p-6 relative overflow-hidden group transition-all duration-150",
                "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-950 focus-visible:ring-offset-1",
                onClick ? "cursor-pointer hover:shadow-md hover:border-zinc-300 active:scale-[0.98]" : ""
            )}
        >
            <div className={cn(
                "absolute -right-4 -bottom-4 opacity-[0.08] transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6",
                activeColorClass?.split(' ')[0]
            )}
            style={{
                maskImage: 'linear-gradient(to bottom, #09090b 50%, transparent 95%)',
                WebkitMaskImage: 'linear-gradient(to bottom, #09090b 50%, transparent 95%)'
            }}>
                <Icon className="w-16 h-16 sm:w-20 sm:h-20 md:w-27.5 md:h-27.5" strokeWidth={1.5} />
            </div>

            {(onClick || info) && (
                <div className="absolute top-2 right-2 sm:top-3 sm:right-3 md:top-4 md:right-4 z-30 flex items-center gap-1 md:gap-2">
                    {info && (
                        <Tooltip content={info} side="top">
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                }}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.stopPropagation();
                                    }
                                }}
                                className="cursor-help text-zinc-400 hover:text-zinc-600 p-1 rounded-full hover:bg-zinc-100 transition-all relative z-40 focus:outline-none focus:ring-1 focus:ring-zinc-950 focus:ring-offset-1 focus:text-zinc-600 focus:bg-zinc-100"
                                aria-label={`Informasi bantuan untuk ${label}`}
                            >
                                <HelpCircle size={14} className="sm:w-4 sm:h-4 md:w-4.5 md:h-4.5" />
                            </button>
                        </Tooltip>
                    )}
                    {onClick && (
                        <div className="text-zinc-300 group-hover:text-zinc-900 group-focus-visible:text-zinc-900 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-focus-visible:translate-x-0.5 group-focus-visible:-translate-y-0.5 transition-all p-1">
                            <ArrowUpRight size={14} className="sm:w-4 sm:h-4 md:w-4.5 md:h-4.5" />
                        </div>
                    )}
                </div>
            )}

            <div className="relative z-10">
                <div className="flex justify-between items-start mb-2 sm:mb-3 md:mb-4">
                    <div className={cn("p-1.5 sm:p-2 md:p-2.5 border rounded-lg", activeColorClass)}>
                        <Icon size={16} className="sm:w-4.5 sm:h-4.5 md:w-5 md:h-5" />
                    </div>
                </div>
                <div className="flex items-center gap-1.5 mb-0.5 md:mb-1">
                    <p className="text-[9px] sm:text-[10px] md:text-xs font-bold text-zinc-400 uppercase tracking-wider line-clamp-1">{label}</p>
                </div>
                <div className="flex items-baseline gap-1 h-7 sm:h-8">
                    {loading ? (
                        <div className="flex items-center h-full">
                            <Loader2 className="animate-spin text-zinc-300 w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6" />
                        </div>
                    ) : error ? (
                        <h3 className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-zinc-300">--</h3>
                    ) : (
                        <>
                            <h3 className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-zinc-900">
                                {typeof value === 'number' ? value.toLocaleString() : (value || 0)}
                            </h3>
                            {suffix && <span className="text-[9px] sm:text-[10px] md:text-xs font-bold text-zinc-400 truncate">{suffix}</span>}
                        </>
                    )}
                </div>
            </div>
        </Card>
    );
};

export default StatCard;

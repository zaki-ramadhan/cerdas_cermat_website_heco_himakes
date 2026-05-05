import React from "react";
import { cn } from "@/utils/utils";

const PenaltyBreakdownPanel = ({
    breakdown = [],
    totalPenalty = 0,
    rawScore = 0,
    finalScore = 0,
    className,
    compact = false,
}) => {
    const normalizedBreakdown = Array.isArray(breakdown) ? breakdown : [];
    const normalizedTotalPenalty = Number(totalPenalty || 0);
    const normalizedRawScore = Number(rawScore || 0);
    const normalizedFinalScore = Number(finalScore || 0);

    return (
        <div
            className={cn(
                "rounded-xl border border-zinc-200 bg-white text-left shadow-sm",
                compact ? "p-3" : "p-4",
                className
            )}
        >
            <div className="flex items-center justify-between gap-3 border-b border-zinc-100 pb-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">Total Penalti</span>
                <span className="text-sm font-bold text-amber-700">-{normalizedTotalPenalty}</span>
            </div>

            <div className={cn("space-y-2", compact ? "mt-2" : "mt-3")}>
                {normalizedBreakdown.length > 0 ? normalizedBreakdown.map((entry) => (
                    <div key={entry.event_type} className="flex items-start justify-between gap-3 text-xs">
                        <div className="min-w-0">
                            <div className="font-semibold text-zinc-800">{entry.label}</div>
                            <div className="text-zinc-500">
                                {entry.count}x @ {entry.penalty_each}
                            </div>
                        </div>
                        <div className="shrink-0 font-semibold text-red-600">-{entry.total_penalty}</div>
                    </div>
                )) : (
                    <div className="text-xs text-zinc-500">
                        Belum ada rincian penalti yang terhitung.
                    </div>
                )}
            </div>

            <div className={cn("grid grid-cols-1 sm:grid-cols-3 gap-2", compact ? "mt-3" : "mt-4")}>
                <div className="rounded-lg bg-zinc-50 px-2.5 py-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Nilai Akhir</div>
                    <div className="text-sm font-semibold text-zinc-800">{normalizedFinalScore}</div>
                </div>
                <div className="rounded-lg bg-zinc-50 px-2.5 py-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Nilai Mentah</div>
                    <div className="text-sm font-semibold text-zinc-800">{normalizedRawScore}</div>
                </div>
                <div className="rounded-lg bg-zinc-50 px-2.5 py-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Potongan</div>
                    <div className="text-sm font-semibold text-amber-700">-{normalizedTotalPenalty}</div>
                </div>
            </div>
        </div>
    );
};

export default PenaltyBreakdownPanel;

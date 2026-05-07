import React from "react";
import { Card } from "@/components/ui";
import { cn } from "@/utils/utils";
import { participantMicroLabelClass, participantNumberBadgeClass } from "@/utils/participantTypography";

const LegendItem = ({ color, label, count, badgeColor, badgeBorder }) => (
    <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
            <div className={cn("w-3.5 h-3.5 rounded-sm", color)}></div>
            <span className="font-semibold">{label}</span>
        </div>
        {count !== undefined && (
            <span className={cn(`aspect-square flex items-center px-2 py-0.5 rounded-md border ${participantNumberBadgeClass}`, badgeColor, badgeBorder)}>
                {count}
            </span>
        )}
    </div>
);

const ExamNavigation = ({ questions, currentIdx, setCurrentIdx, answers, flagged }) => {
    const totalAnswered = Object.keys(answers).length;
    const totalFlagged = Object.values(flagged).filter(Boolean).length;
    const totalEmpty = questions.length - totalAnswered;

    return (
        <Card className="flex-1 flex flex-col border-zinc-100 shadow-sm">
            <div className="p-4 border-b border-zinc-50 flex justify-between items-center">
                <span className="font-bold text-zinc-700">Navigasi Soal</span>
                <span className={`${participantMicroLabelClass} bg-zinc-100 text-zinc-600 px-2.5 py-1 rounded-md`}>{questions.length} Soal</span>
            </div>
            <div className="sm:hidden px-3 py-3 overflow-x-auto">
                <div className="flex items-center gap-2 min-w-max">
                    {questions.map((q, idx) => (
                        <button
                            key={q.id}
                            onClick={() => setCurrentIdx(idx)}
                            className={cn(
                                "h-10 min-w-[42px] px-3 rounded-full text-sm font-bold transition-all border cursor-pointer active:scale-95",
                                currentIdx === idx ? "bg-zinc-900 text-white border-zinc-900 shadow-sm" :
                                flagged[q.id] ? "bg-amber-400 text-white border-amber-400" :
                                answers[q.id] ? "bg-blue-100 text-blue-700 border-blue-100" :
                                "bg-white text-zinc-500 border-zinc-200 hover:bg-zinc-50"
                            )}
                        >
                            {idx + 1}
                        </button>
                    ))}
                </div>
            </div>
            <div className="hidden sm:grid p-4 grid-cols-5 gap-3 overflow-y-auto max-h-[400px]">
                {questions.map((q, idx) => (
                    <button
                        key={q.id}
                        onClick={() => setCurrentIdx(idx)}
                        className={cn(
                            "aspect-square rounded-lg text-base font-bold transition-all border cursor-pointer active:scale-95",
                            currentIdx === idx ? "ring-2 ring-offset-2 ring-blue-600 bg-blue-600 text-white border-blue-600" :
                            flagged[q.id] ? "bg-amber-400 text-white border-amber-400" :
                            answers[q.id] ? "bg-blue-100 text-blue-600 border-blue-100" :
                            "bg-white text-zinc-400 border-zinc-100 hover:bg-zinc-50"
                        )}
                    >
                        {idx + 1}
                    </button>
                ))}
            </div>
            <div className="mt-auto p-4 border-t border-zinc-50 bg-zinc-50/50">
                <div className={`${participantMicroLabelClass} text-zinc-400 mb-3`}>Keterangan</div>
                <div className="text-xs text-zinc-600 grid grid-cols-2 gap-x-4 gap-y-3">
                    <LegendItem color="bg-blue-600" label="Sekarang" />
                    <LegendItem
                        color="bg-blue-100 border border-blue-200"
                        label="Terjawab"
                        count={totalAnswered}
                        badgeColor="text-blue-700 bg-blue-50"
                        badgeBorder="border-blue-100"
                    />
                    <LegendItem
                        color="bg-amber-400"
                        label="Ragu-Ragu"
                        count={totalFlagged}
                        badgeColor="text-amber-700 bg-amber-50"
                        badgeBorder="border-amber-100"
                    />
                    <LegendItem
                        color="bg-white border border-zinc-200"
                        label="Belum terjawab"
                        count={totalEmpty}
                        badgeColor="text-zinc-500 bg-white"
                        badgeBorder="border-zinc-200"
                    />
                </div>
            </div>
        </Card>
    );
};

export default ExamNavigation;

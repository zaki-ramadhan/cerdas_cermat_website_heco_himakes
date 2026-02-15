import React from "react";
import { Card } from "@/components/ui";
import { cn } from "@/utils/utils";

const ExamNavigation = ({ questions, currentIdx, setCurrentIdx, answers, flagged }) => {
    return (
        <Card className="flex-1 flex flex-col border-zinc-100 shadow-sm">
            <div className="p-4 border-b border-zinc-50 font-bold text-zinc-700">Navigasi Soal</div>
            <div className="p-4 grid grid-cols-5 gap-3 overflow-y-auto max-h-[400px]">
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
            <div className="mt-auto p-4 border-t border-zinc-50 bg-zinc-50/50 text-[10px] text-zinc-500 grid grid-cols-2 gap-2">
                <div className="flex items-center gap-2"><div className="w-3 h-3 bg-blue-600 rounded-sm"></div> Sekarang</div>
                <div className="flex items-center gap-2"><div className="w-3 h-3 bg-blue-100 border border-blue-200 rounded-sm"></div> Terjawab</div>
                <div className="flex items-center gap-2"><div className="w-3 h-3 bg-amber-400 rounded-sm"></div> Ragu-Ragu</div>
                <div className="flex items-center gap-2"><div className="w-3 h-3 bg-white border border-zinc-200 rounded-sm"></div> Kosong</div>
            </div>
        </Card>
    );
};

export default ExamNavigation;

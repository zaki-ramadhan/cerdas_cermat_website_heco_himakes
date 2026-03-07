import React from "react";
import { CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui";
import { cn } from "@/utils/utils";
import MathContent from "@/components/MathContent";

const QuestionDetailView = ({ item }) => {
    return (
        <div className="space-y-5">
            <div className="bg-zinc-50 p-5 rounded-xl border border-zinc-100 shadow-sm">
                <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2">Isi Pertanyaan</p>
                <MathContent
                    content={item.question_text}
                    className="text-sm font-medium text-zinc-800 leading-relaxed !p-0 break-words overflow-x-auto custom-scrollbar"
                />
                <div className="mt-4 flex items-center gap-2">
                    <Badge variant="outline" className="bg-white text-[10px] uppercase font-bold text-zinc-500 border-zinc-200">
                        {item.category?.name || 'KATEGORI UMUM'}
                    </Badge>
                </div>
            </div>

            <div className="space-y-2">
                <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider px-1">Opsi Jawaban</p>
                {item.options?.map((opt, i) => (
                    <div
                        key={i}
                        className={cn(
                            "p-4 rounded-xl border flex items-center gap-4 transition-all shadow-sm overflow-hidden",
                            opt.is_correct ? "bg-emerald-50/50 border-emerald-200 text-emerald-900" : "bg-white border-zinc-100 text-zinc-600"
                        )}
                    >
                        <div className={cn(
                            "w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black border shrink-0",
                            opt.is_correct ? "bg-emerald-600 border-emerald-600 text-white shadow-sm" : "bg-zinc-50 border-zinc-200 text-zinc-400"
                        )}>
                            {String.fromCharCode(65+i)}
                        </div>

                        <MathContent
                            content={opt.option_text}
                            className="text-sm font-medium flex-1 min-w-0 break-words overflow-x-auto custom-scrollbar"
                        />

                        {!!opt.is_correct && <CheckCircle2 size={18} className="ml-auto text-emerald-600 shrink-0" />}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default QuestionDetailView;

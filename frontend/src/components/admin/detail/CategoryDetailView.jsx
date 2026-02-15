import React from "react";
import MathContent from "@/components/MathContent";

const CategoryDetailView = ({ item }) => {
    return (
        <div className="space-y-6">
            <div className="bg-zinc-50 p-6 rounded-xl border border-zinc-100 text-center">
                <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2">Nama Kategori</p>
                <h4 className="text-lg font-semibold text-zinc-900 break-words">{item.name}</h4>
                {item.description && (
                    <p className="text-xs text-zinc-600 mt-2 italic leading-relaxed break-words">"{item.description}"</p>
                )}
                <p className="text-xs text-zinc-500 font-medium mt-1">Tersedia {item.questions_count || 0} Pertanyaan</p>
            </div>
            <div className="space-y-2">
                <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider px-1">Daftar Pertanyaan</p>
                <div className="space-y-2">
                    {item.questions?.map((q, idx) => (
                        <div key={q.id} className="p-4 bg-white rounded-xl border border-zinc-100 flex gap-4 items-start">
                            <span className="text-xs font-bold text-zinc-300 mt-0.5 shrink-0">{idx + 1}</span>
                            <MathContent content={q.question_text} className="text-xs font-medium text-zinc-700 leading-relaxed !p-0 flex-1 min-w-0 break-words" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default CategoryDetailView;

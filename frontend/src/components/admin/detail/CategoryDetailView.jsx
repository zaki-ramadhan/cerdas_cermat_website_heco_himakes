import React from "react";
import { useNavigate } from "react-router";
import MathContent from "@/components/MathContent";
import { ExternalLink } from "lucide-react";

const CategoryDetailView = ({ item }) => {
    const navigate = useNavigate();
    const hasQuestions = item.questions && item.questions.length > 0;

    const handleQuestionClick = (questionText) => {
        const cleanSearch =     questionText.replace(/<[^>]*>?/gm, '').trim().slice(0, 50);
        navigate(`/admin/questions?search=${encodeURIComponent(cleanSearch)}`);
    };

    return (
        <div className="space-y-6">
            <div className="bg-zinc-50 p-6 rounded-xl border border-zinc-100 text-center">
                <p className="text-[11px] md:text-xs font-semibold text-zinc-400 uppercase tracking-widest mb-2">Nama Kategori</p>
                <h4 className="text-base md:text-lg font-semibold text-zinc-900 wrap-break-word leading-tight">{item.name}</h4>

                <div className="mt-3">
                    {item.description ? (
                        <p className="text-xs md:text-sm text-zinc-600 italic leading-relaxed wrap-break-word px-4">"{item.description}"</p>
                    ) : (
                        <p className="text-[11px] md:text-xs text-zinc-400 font-medium italic leading-relaxed">Tidak ada deskripsi untuk kategori ini.</p>
                    )}
                </div>

                <div className="mt-4 pt-4 border-t border-zinc-200/60 inline-block px-6">
                    <p className="text-xs md:text-sm text-zinc-500 font-medium">
                        Total: <span className="text-zinc-900 font-bold">{item.questions_count || 0}</span> Pertanyaan
                    </p>
                </div>
            </div>

            <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                    <p className="text-[11px] md:text-xs font-semibold text-zinc-400 uppercase tracking-wider">Daftar Pertanyaan Terkait</p>
                    {/* {hasQuestions && <span className="text-[10px] text-zinc-400 font-medium italic">* Klik soal untuk mengelola</span>} */}
                </div>

                <div className="space-y-2 max-h-100 overflow-y-auto pr-1 custom-scrollbar">
                    {hasQuestions ? (
                        item.questions.map((q, idx) => (
                            <button
                                key={q.id}
                                type="button"
                                onClick={(e) => {
                                    e.preventDefault();
                                    handleQuestionClick(q.question_text);
                                }}
                                className="w-full text-left p-4 bg-white rounded-xl border border-zinc-100 flex gap-4 items-start hover:border-blue-400 hover:shadow-sm hover:shadow-blue-500/5 transition-all group relative cursor-pointer outline-none focus:ring-2 focus:ring-blue-100"
                            >
                                <span className="text-[11px] font-bold text-zinc-300 group-hover:text-blue-500 transition-colors mt-0.5 shrink-0 bg-zinc-50 w-6 h-6 flex items-center justify-center rounded-full border border-zinc-100 group-hover:border-blue-100">
                                    {idx + 1}
                                </span>
                                <div className="flex-1 min-w-0 pr-6">
                                    <MathContent content={q.question_text} className="text-xs md:text-sm font-medium text-zinc-700 leading-relaxed p-0! wrap-break-word overflow-x-auto custom-scrollbar [&_.katex-display]:overflow-x-auto [&_.katex-display]:overflow-y-hidden" />
                                </div>
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-all text-blue-500 translate-x-2 group-hover:translate-x-0">
                                    <ExternalLink size={14} />
                                </div>
                            </button>
                        ))
                    ) : (
                        <div className="py-12 text-center bg-zinc-50/50 rounded-xl border border-dashed border-zinc-200">
                            <p className="text-xs md:text-sm text-zinc-400 font-medium italic">Belum ada pertanyaan yang menggunakan kategori ini.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CategoryDetailView;

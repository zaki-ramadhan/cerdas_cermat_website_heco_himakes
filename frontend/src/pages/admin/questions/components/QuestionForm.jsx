import React, { useEffect } from "react";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import { Check, AlertCircle } from "lucide-react";
import { cn } from "@/utils/utils";
import MathGuide from "./MathGuide";

export const QuestionForm = ({ formData, setFormData, categories, editMode, errors = {} }) => {
    useEffect(() => {
        if (!formData.options || formData.options.length === 0) {
            const initialOptions = [
                { option_text: "", is_correct: true },
                { option_text: "", is_correct: false },
                { option_text: "", is_correct: false },
                { option_text: "", is_correct: false },
            ];
            setFormData(prev => ({ ...prev, options: prev.options && prev.options.length > 0 ? prev.options : initialOptions }));
        }
    }, [formData.options, setFormData]);

    useEffect(() => {
        if (formData.points == null) setFormData(prev => ({ ...prev, points: 1 }));
    }, [formData.points, setFormData]);

    const handleOptionChange = (index, value) => {
        const newOptions = [...(formData.options || [])];
        if (!newOptions[index]) newOptions[index] = { option_text: "", is_correct: false };
        newOptions[index].option_text = value;
        setFormData({ ...formData, options: newOptions });
    };

    const handleToggleCorrect = (index) => {
        const newOptions = (formData.options || []).map((opt, i) => ({ ...opt, is_correct: i === index }));
        setFormData({ ...formData, options: newOptions });
    };

    const mainQuillModules = { toolbar: [[{ header: [1, 2, 3, false] }], ["bold", "italic", "underline", "strike"], [{ list: "ordered" }, { list: "bullet" }]] };
    const optionQuillModules = { toolbar: [["bold", "italic", "underline", "strike"], [{ list: "ordered" }, { list: "bullet" }]] };

    const hasCorrectAnswer = (formData.options || []).some(opt => opt.is_correct);

    return (
        <div className="space-y-6 text-left">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <label className={cn("text-xs font-semibold uppercase tracking-wider", errors.category_id ? "text-red-600" : "text-zinc-400")}>
                        Kategori Soal <span className="text-red-500">*</span>
                    </label>
                    <select
                        value={formData.category_id || ""}
                        className={cn(
                            "w-full bg-white border rounded-xl h-11 px-4 text-sm focus:ring-4 outline-none transition-all shadow-sm font-medium",
                            errors.category_id ? "border-red-500 ring-red-100 ring-4" : "border-zinc-200 focus:ring-zinc-100 focus:border-zinc-400"
                        )}
                        onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                        required
                    >
                        <option value="">Pilih Kategori</option>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    {errors.category_id && <div className="flex items-center gap-1.5 text-red-600 animate-in slide-in-from-left-1 duration-200"><AlertCircle size={12} /><p className="text-[11px] font-semibold">{errors.category_id[0]}</p></div>}
                </div>

                <div className="space-y-2">
                    <label className={cn("text-xs font-semibold uppercase tracking-wider", errors.points ? "text-red-600" : "text-zinc-400")}>
                        Poin Soal <span className="text-red-500">*</span>
                    </label>
                    <input
                        type="number"
                        min="0"
                        value={formData.points || 0}
                        className={cn(
                            "w-full bg-white border rounded-xl h-11 px-4 text-sm focus:ring-4 outline-none transition-all shadow-sm font-medium",
                            errors.points ? "border-red-500 ring-red-100 ring-4" : "border-zinc-200 focus:ring-zinc-100 focus:border-zinc-400"
                        )}
                        onChange={(e) => setFormData({ ...formData, points: parseInt(e.target.value) || 0 })}
                    />
                    {errors.points && <div className="flex items-center gap-1.5 text-red-600 animate-in slide-in-from-left-1 duration-200"><AlertCircle size={12} /><p className="text-[11px] font-semibold">{errors.points[0]}</p></div>}
                </div>
            </div>

            <div className="space-y-2">
                <label className={cn("text-xs font-semibold uppercase tracking-wider", errors.question_text ? "text-red-600" : "text-zinc-400")}>
                    Isi Pertanyaan <span className="text-red-500">*</span>
                </label>
                <style>{`
                    .ql-container { border-bottom-left-radius: 0.75rem; border-bottom-right-radius: 0.75rem; border-color: #e4e4e7 !important; transition: all 0.2s; }
                    .ql-toolbar { border-top-left-radius: 0.75rem; border-top-right-radius: 0.75rem; border-color: #e4e4e7 !important; background: #fafafa; }
                    .ql-editor { min-height: 180px; font-size: 15px; line-height: 1.6; }
                    .opt-editor .ql-editor { min-height: 100px; font-size: 14px; padding: 12px; }
                    .error-quill .ql-container, .error-quill .ql-toolbar { border-color: #ef4444 !important; }
                `}</style>
                <div className={cn("rounded-xl overflow-hidden shadow-sm relative z-20 transition-all", errors.question_text ? "error-quill ring-4 ring-red-100" : "")}>
                    <ReactQuill theme="snow" value={formData.question_text || ""} onChange={(content) => setFormData({ ...formData, question_text: content })} modules={mainQuillModules} placeholder="Tulis soal..." className="bg-white" />
                </div>
                {errors.question_text && <div className="flex items-center gap-1.5 text-red-600 animate-in slide-in-from-left-1 duration-200 px-1 mt-1"><AlertCircle size={12} /><p className="text-[11px] font-semibold">{errors.question_text[0]}</p></div>}
                <MathGuide />
            </div>

            <div className="space-y-4 pt-4 border-t border-zinc-100">
                <div className="flex items-center justify-between px-1">
                    <label className={cn("text-xs font-semibold uppercase tracking-wider", !hasCorrectAnswer ? "text-amber-600 animate-pulse" : "text-zinc-400")}>
                        Pilihan Jawaban {!hasCorrectAnswer && "(Pilih Kunci Jawaban!)"}
                    </label>
                    {errors.options && <div className="flex items-center gap-1.5 text-red-600 animate-bounce"><AlertCircle size={12} /><p className="text-[11px] font-semibold">{errors.options[0]}</p></div>}
                </div>
                <div className="grid grid-cols-1 gap-6">
                    {(formData.options || []).slice(0, 4).map((opt, index) => (
                        <div key={`opt-${index}`} className={cn(
                            "p-5 rounded-2xl border transition-all shadow-sm relative overflow-hidden",
                            opt.is_correct ? "border-emerald-500 bg-emerald-50/20 ring-4 ring-emerald-50" :
                            (errors[`options.${index}.option_text`] ? "border-red-500 bg-red-50/10 ring-4 ring-red-50" : "border-zinc-100 bg-white hover:border-zinc-200")
                        )}>
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-3">
                                    <div className={cn(
                                        "w-8 h-8 rounded-lg flex items-center justify-center text-sm font-semibold border transition-all",
                                        opt.is_correct ? "bg-emerald-600 text-white border-emerald-600 shadow-lg scale-110" : "bg-zinc-50 text-zinc-400 border-zinc-200"
                                    )}>
                                        {String.fromCharCode(65 + index)}
                                    </div>
                                    <span className={cn("text-xs font-semibold uppercase tracking-tight", opt.is_correct ? "text-emerald-700" : "text-zinc-500")}>Opsi {String.fromCharCode(65 + index)}</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleToggleCorrect(index)}
                                    className={cn(
                                        "px-3 py-1.5 rounded-lg text-[10px] font-semibold uppercase transition-all border cursor-pointer active:scale-95 flex items-center gap-1.5",
                                        opt.is_correct ? "bg-emerald-600 text-white border-emerald-600 shadow-md" : "bg-white text-zinc-400 border-zinc-200 hover:bg-zinc-50 hover:text-zinc-600"
                                    )}
                                >
                                    {opt.is_correct ? <><Check size={12} strokeWidth={4} /> Kunci Jawaban</> : "Set Sebagai Kunci Jawaban"}
                                </button>
                            </div>
                            <div className={cn("rounded-xl overflow-hidden opt-editor border relative z-20 transition-all", errors[`options.${index}.option_text`] ? "error-quill" : "border-zinc-200 focus-within:border-zinc-400")}>
                                <ReactQuill theme="snow" value={opt.option_text || ""} onChange={(val) => handleOptionChange(index, val)} modules={optionQuillModules} placeholder={`Tulis jawaban ${String.fromCharCode(65 + index)}...`} className="bg-white" />
                            </div>
                            {errors[`options.${index}.option_text`] && <div className="flex items-center gap-1.5 text-red-600 mt-2 px-1 animate-in slide-in-from-top-1 duration-200"><AlertCircle size={10} /><p className="text-[10px] font-semibold">{errors[`options.${index}.option_text`][0]}</p></div>}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default QuestionForm;

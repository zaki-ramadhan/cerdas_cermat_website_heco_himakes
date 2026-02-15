import React, { useState, useEffect } from "react";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import { cn } from "@/utils/utils";
import MathGuide from "./MathGuide";

export const QuestionForm = ({ formData, setFormData, categories, editMode, errors = {} }) => {
    const [lastCopied, setLastCopied] = useState(null);

    useEffect(() => {
        if (!formData.options || formData.options.length === 0) {
            const initialOptions = [
                { option_text: "", is_correct: true },
                { option_text: "", is_correct: false },
                { option_text: "", is_correct: false },
                { option_text: "", is_correct: false },
            ];
            setFormData(prev => ({
                ...prev,
                options: prev.options && prev.options.length > 0 ? prev.options : initialOptions,
            }));
        }
    }, [formData.options, setFormData]);

    useEffect(() => {
        if (formData.points == null) {
            setFormData(prev => ({ ...prev, points: 1 }));
        }
    }, [formData.points, setFormData]);

    const handleOptionChange = (index, value) => {
        const newOptions = [...(formData.options || [])];
        if (!newOptions[index]) {
            newOptions[index] = { option_text: "", is_correct: false };
        }
        newOptions[index].option_text = value;
        setFormData({ ...formData, options: newOptions });
    };

    const handleToggleCorrect = (index) => {
        const newOptions = (formData.options || []).map((opt, i) => ({
            ...opt,
            is_correct: i === index,
        }));
        setFormData({ ...formData, options: newOptions });
    };

    const mainQuillModules = {
        toolbar: [[{ header: [1, 2, 3, false] }], ["bold", "italic", "underline", "strike"], [{ list: "ordered" }, { list: "bullet" }]],
    };

    const optionQuillModules = {
        toolbar: [["bold", "italic", "underline", "strike"], [{ list: "ordered" }, { list: "bullet" }]],
    };

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4">
                <div className="space-y-2">
                    <label className={cn("text-sm font-medium leading-none mb-2 block transition-colors", errors.category_id ? "text-red-600" : "text-zinc-700")}>
                        Kategori Soal<span className="text-red-500 ml-1">*</span>
                    </label>
                    <select
                        value={formData.category_id || ""}
                        className={cn(
                            "w-full bg-white border rounded-xl h-11 px-4 text-sm focus:ring-2 focus:ring-zinc-950 outline-none transition-all shadow-sm",
                            errors.category_id ? "border-red-500" : "border-zinc-200"
                        )}
                        onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                        required
                    >
                        <option value="">Pilih Kategori</option>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    {errors.category_id && <p className="text-xs text-red-600 font-bold">{errors.category_id[0]}</p>}
                </div>
            </div>

            <div className="space-y-2">
                <label className={cn("text-sm font-medium leading-none mb-2 block transition-colors", errors.question_text ? "text-red-600" : "text-zinc-700")}>Isi Pertanyaan</label>
                <style>{`
                    .ql-container { border-bottom-left-radius: 0.75rem; border-bottom-right-radius: 0.75rem; border-color: #e4e4e7 !important; }
                    .ql-toolbar { border-top-left-radius: 0.75rem; border-top-right-radius: 0.75rem; border-color: #e4e4e7 !important; background: #fafafa; }
                    .ql-editor { min-height: 180px; font-size: 15px; line-height: 1.6; }
                    .opt-editor .ql-editor { min-height: 100px; font-size: 14px; padding: 12px; }
                    .ql-snow.ql-toolbar button:hover, .ql-snow .ql-toolbar button:hover { color: #18181b; }
                `}</style>
                <div className={cn("rounded-xl overflow-hidden shadow-sm relative z-20", errors.question_text ? "ring-2 ring-red-100" : "")}>
                    <ReactQuill
                        theme="snow"
                        value={formData.question_text || ""}
                        onChange={(content) => setFormData({ ...formData, question_text: content })}
                        modules={mainQuillModules}
                        placeholder="Tulis soal, buat daftar, atau masukkan rumus matematika..."
                        className="bg-white"
                    />
                </div>
                <MathGuide onCopy={setLastCopied} />
            </div>

            <div className="space-y-4 pt-4 border-t border-zinc-100">
                <label className={cn("text-xs font-black uppercase tracking-[0.1em] text-zinc-400 mb-2 block", errors.options ? "text-red-600" : "")}>Pilihan Jawaban</label>
                <div className="space-y-6">
                    {(formData.options || []).slice(0, 4).map((opt, index) => (
                        <div key={`opt-${index}`} className={cn("p-5 rounded-2xl border transition-all shadow-sm", opt.is_correct ? "border-emerald-200 bg-emerald-50/20" : "border-zinc-100 bg-white")}>
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-3">
                                    <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center text-sm font-black border", opt.is_correct ? "bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-200" : "bg-zinc-50 text-zinc-400 border-zinc-200")}>
                                        {String.fromCharCode(65 + index)}
                                    </div>
                                    <span className="text-xs font-bold text-zinc-500 uppercase">Opsi Jawaban {String.fromCharCode(65 + index)}</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleToggleCorrect(index)}
                                    className={cn(
                                        "px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-black uppercase transition-all border cursor-pointer active:scale-95",
                                        opt.is_correct ? "bg-emerald-600 text-white border-emerald-600 shadow-sm" : "bg-white text-zinc-400 border-zinc-200 hover:border-zinc-400 hover:text-zinc-600 hover:bg-zinc-50"
                                    )}
                                >
                                    {opt.is_correct ? "✓ Kunci Jawaban" : "Set Sebagai Kunci"}
                                </button>
                            </div>
                            <div className={cn("rounded-xl overflow-hidden opt-editor border relative z-20", errors[`options.${index}.option_text`] ? "border-red-500 ring-2 ring-red-100" : "border-zinc-200")}>
                                <ReactQuill
                                    theme="snow"
                                    value={opt.option_text || ""}
                                    onChange={(val) => handleOptionChange(index, val)}
                                    modules={optionQuillModules}
                                    placeholder={`Ketik pilihan jawaban ${String.fromCharCode(65 + index)}...`}
                                    className="bg-white"
                                />
                            </div>
                            {errors[`options.${index}.option_text`] && (
                                <p className="text-[10px] sm:text-xs text-red-600 font-bold mt-2">{errors[`options.${index}.option_text`][0]}</p>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default QuestionForm;

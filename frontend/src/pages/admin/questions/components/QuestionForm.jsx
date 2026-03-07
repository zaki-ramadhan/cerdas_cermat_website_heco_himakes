import React, { useState, useEffect, useRef } from "react";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import {
    Copy,
    Check,
    ChevronDown,
    ChevronUp,
    Search,
    X,
    Inbox,
    Lightbulb,
    AlertCircle
} from "lucide-react";
import { cn, copyToClipboard } from "@/utils/utils";
import MathContent from "@/components/MathContent";

const MathGuide = ({ onCopy }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const guideRef = useRef(null);

    const handleCopy = (code, label) => {
        copyToClipboard(code, label);
        if (onCopy) onCopy({ code, label });
    };

    const handleToggle = () => {
        if (guideRef.current) {
            const rect = guideRef.current.getBoundingClientRect();
            if (rect.top <= 25) {
                window.scrollTo({ top: guideRef.current.offsetTop - 20, behavior: "smooth" });
                if (!isOpen) setIsOpen(true);
                return;
            }
        }
        setIsOpen(!isOpen);
    };

    const formulas = [
        { code: "$\\frac{a}{b}$", label: "Pecahan (a per b)" },
        { code: "$\\sqrt{x}$", label: "Akar Kuadrat" },
        { code: "$x^{y}$", label: "Pangkat (x pangkat y)" },
        { code: "$x_{i}$", label: "Indeks Bawah (Subscript)" },
        { code: "$\\int_{a}^{b}$", label: "Integral Tentu" },
        { code: "$\\sum_{i=1}^{n}$", label: "Sigma (Penjumlahan)" },
        { code: "$\\lim_{x \to \infty}$", label: "Limit Tak Hingga" },
        { code: "$\\sin(x)$", label: "Sinus (Trigonometri)" },
        { code: "$\\cos(x)$", label: "Cosinus" },
        { code: "$\\tan(x)$", label: "Tangen" },
        { code: "$\\log(x)$", label: "Logaritma" },
        { code: "$\\pi$", label: "Simbol Pi (π)" },
        { code: "$\\alpha$", label: "Simbol Alpha (α)" },
        { code: "$\\beta$", label: "Simbol Beta (β)" },
        { code: "$\\le$", label: "Kurang dari sama dengan (≤)" },
        { code: "$\\ge$", label: "Lebih dari sama dengan (≥)" },
        { code: "$\\pm$", label: "Simbol Plus Minus (±)" },
        { code: "$\\times$", label: "Simbol Perkalian (×)" },
        { code: "$\\div$", label: "Simbol Pembagian (÷)" },
    ];

    const filteredFormulas = formulas.filter(f => f.label.toLowerCase().includes(searchTerm.toLowerCase()) || f.code.toLowerCase().includes(searchTerm.toLowerCase()));

    return (
        <div ref={guideRef} className="mt-6 border border-zinc-200 rounded-xl overflow-hidden bg-white shadow-sm transition-all sticky top-4 z-40">
            <div className="bg-zinc-50 px-5 py-4 border-b border-zinc-200">
                <div onClick={handleToggle} className="flex items-center justify-between cursor-pointer select-none mb-3">
                    <div className="flex items-center gap-2">
                        <h4 className="text-sm font-semibold text-zinc-900">Bantuan Penulisan Rumus</h4>
                        <span className="text-[10px] sm:text-xs bg-zinc-200 text-zinc-600 px-1.5 py-0.5 rounded font-semibold">{isOpen ? "Sembunyikan" : "Tampilkan"}</span>
                    </div>
                    <div className="text-zinc-400">{isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}</div>
                </div>
                <div className="relative group/search">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within/search:text-zinc-600 transition-colors" size={16} />
                    <input
                        type="text"
                        placeholder="Cari rumus (misal: akar, pecahan)..."
                        className="w-full bg-white border border-zinc-200 rounded-lg py-2.5 pl-10 pr-9 text-sm font-medium focus:outline-none focus:border-zinc-400 focus:ring-2 focus:ring-zinc-100 transition-all placeholder:text-zinc-400"
                        value={searchTerm}
                        onChange={(e) => { setSearchTerm(e.target.value); if (!isOpen && e.target.value) setIsOpen(true); }}
                        onClick={(e) => e.stopPropagation()}
                    />
                    {searchTerm && <button onClick={(e) => { e.stopPropagation(); setSearchTerm(""); }} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-zinc-100 rounded-full text-zinc-400 hover:text-zinc-600 transition-all"><X size={14} /></button>}
                </div>
            </div>
            {isOpen && (
                <div className="animate-in slide-in-from-top-2 duration-200">
                    <div className="px-5 py-3 bg-blue-50/50 border-b border-blue-100 text-xs text-blue-800 font-medium flex items-center gap-2"><Lightbulb size={16} className="text-blue-600" /> Variabel (a, b, x, y) dapat diganti angka.</div>
                    <div className="divide-y divide-zinc-100 max-h-[300px] overflow-y-auto custom-scrollbar">
                        {filteredFormulas.length > 0 ? filteredFormulas.map((item, idx) => {
                            return (
                                <div key={idx} onClick={() => handleCopy(item.code, item.label)} className="flex items-center justify-between px-6 py-4 transition-all cursor-pointer group hover:bg-zinc-100">
                                    <div className="flex flex-col gap-1.5">
                                        <span className="text-sm font-medium transition-colors text-zinc-700">{item.label}</span>
                                        <div className="flex items-center gap-2"><code className="text-sm font-mono px-2 py-0.5 rounded border transition-all bg-white border-zinc-200 text-zinc-600 group-hover:border-zinc-300">{item.code}</code></div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="px-2 py-1 rounded-md border border-zinc-200 bg-zinc-50 text-zinc-700 text-sm"><MathContent content={item.code} className="text-sm text-zinc-700 [&_p]:m-0" /></div>
                                        <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1.5 text-zinc-400 text-xs uppercase tracking-wider font-semibold transition-all"><Copy size={14} /> Salin</div>
                                    </div>
                                </div>
                            );
                        }) : <div className="p-12 flex flex-col items-center justify-center text-center animate-in fade-in zoom-in-95 duration-300"><div className="w-16 h-16 bg-zinc-50 rounded-full flex items-center justify-center mb-4 border border-zinc-100"><Inbox className="w-8 h-8 text-zinc-200" /></div><h5 className="text-sm font-semibold text-zinc-900 mb-1">Rumus Tidak Ditemukan</h5><p className="text-xs text-zinc-500 max-w-[200px] leading-relaxed">Tidak ada hasil untuk "{searchTerm}".</p><button onClick={() => setSearchTerm("")} className="mt-4 text-[10px] sm:text-xs font-semibold text-blue-600 uppercase tracking-widest hover:underline">Bersihkan</button></div>}
                    </div>
                </div>
            )}
        </div>
    );
};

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
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <label className={cn("text-xs font-semibold uppercase tracking-wider transition-colors", errors.category_id ? "text-red-600" : "text-zinc-400")}>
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
                    <label className={cn("text-xs font-semibold uppercase tracking-wider transition-colors", errors.points ? "text-red-600" : "text-zinc-400")}>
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
                <label className={cn("text-xs font-semibold uppercase tracking-wider transition-colors", errors.question_text ? "text-red-600" : "text-zinc-400")}>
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
                <MathGuide onCopy={setLastCopied} />
            </div>

            <div className="space-y-4 pt-4 border-t border-zinc-100">
                <div className="flex items-center justify-between px-1">
                    <label className={cn("text-xs font-semibold uppercase tracking-wider transition-colors", !hasCorrectAnswer ? "text-amber-600 animate-pulse" : "text-zinc-400")}>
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

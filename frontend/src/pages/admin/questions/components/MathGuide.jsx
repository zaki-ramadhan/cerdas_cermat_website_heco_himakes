import React, { useState, useRef } from "react";
import { Copy, ChevronDown, ChevronUp, Search, X, Inbox, Lightbulb } from "lucide-react";
import { copyToClipboard } from "@/utils/utils";
import MathContent from "@/components/MathContent";

const FORMULAS = [
    { code: "$\\frac{a}{b}$", label: "Pecahan (a per b)" },
    { code: "$\\sqrt{x}$", label: "Akar Kuadrat" },
    { code: "$x^{y}$", label: "Pangkat (x pangkat y)" },
    { code: "$x_{i}$", label: "Indeks Bawah (Subscript)" },
    { code: "$\\int_{a}^{b}$", label: "Integral Tentu" },
    { code: "$\\sum_{i=1}^{n}$", label: "Sigma (Penjumlahan)" },
    { code: "$\\lim_{x \\to \\infty}$", label: "Limit Tak Hingga" },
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

const MathGuide = ({ onCopy }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const guideRef = useRef(null);

    const handleCopy = (code, label) => {
        copyToClipboard(code, label);
        if (onCopy) onCopy({ code, label });
    };

    const handleToggle = () => {
        if (guideRef.current && !isOpen) {
            const rect = guideRef.current.getBoundingClientRect();
            if (rect.top <= 25) {
                window.scrollTo({ top: guideRef.current.offsetTop - 20, behavior: "smooth" });
            }
        }
        setIsOpen(!isOpen);
    };

    const filteredFormulas = FORMULAS.filter(f => 
        f.label.toLowerCase().includes(searchTerm.toLowerCase()) || 
        f.code.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div ref={guideRef} className="mt-6 border border-zinc-200 rounded-xl overflow-hidden bg-white shadow-sm transition-all sticky top-4 z-40">
            <div className="bg-zinc-50 px-5 py-4 border-b border-zinc-200">
                <div onClick={handleToggle} className="flex items-center justify-between cursor-pointer select-none mb-3">
                    <div className="flex items-center gap-2">
                        <h4 className="text-sm font-semibold text-zinc-900">Bantuan Penulisan Rumus</h4>
                        <span className="text-[10px] sm:text-xs bg-zinc-200 text-zinc-600 px-1.5 py-0.5 rounded font-semibold">
                            {isOpen ? "Sembunyikan" : "Tampilkan"}
                        </span>
                    </div>
                    <div className="text-zinc-400">{isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}</div>
                </div>
                <div className="relative group/search">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within/search:text-zinc-600 transition-colors" size={16} />
                    <input
                        type="text"
                        placeholder="Cari rumus (misal: akar, pecahan)..."
                        className="w-full bg-white border border-zinc-200 rounded-lg py-2.5 pl-10 pr-9 text-sm font-medium focus:outline-none focus:border-zinc-400 focus:ring-2 focus:ring-zinc-100 transition-all"
                        value={searchTerm}
                        onChange={(e) => { setSearchTerm(e.target.value); if (!isOpen && e.target.value) setIsOpen(true); }}
                        onClick={(e) => e.stopPropagation()}
                    />
                    {searchTerm && (
                        <button onClick={(e) => { e.stopPropagation(); setSearchTerm(""); }} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-zinc-100 rounded-full text-zinc-400 hover:text-zinc-600 transition-all">
                            <X size={14} />
                        </button>
                    )}
                </div>
            </div>
            {isOpen && (
                <div className="animate-in slide-in-from-top-2 duration-200">
                    <div className="px-5 py-3 bg-blue-50/50 border-b border-blue-100 text-xs text-blue-800 font-medium flex items-center gap-2">
                        <Lightbulb size={16} className="text-blue-600" /> Variabel (a, b, x, y) dapat diganti angka.
                    </div>
                    <div className="divide-y divide-zinc-100 max-h-[300px] overflow-y-auto custom-scrollbar">
                        {filteredFormulas.length > 0 ? filteredFormulas.map((item, idx) => (
                            <div key={idx} onClick={() => handleCopy(item.code, item.label)} className="flex items-center justify-between px-6 py-4 transition-all cursor-pointer group hover:bg-zinc-100">
                                <div className="flex flex-col gap-1.5">
                                    <span className="text-sm font-medium text-zinc-700">{item.label}</span>
                                    <code className="w-fit text-sm font-mono px-2 py-0.5 rounded border bg-white border-zinc-200 text-zinc-600 group-hover:border-zinc-300">
                                        {item.code}
                                    </code>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="px-2 py-1 rounded-md border border-zinc-200 bg-zinc-50 text-zinc-700">
                                        <MathContent content={item.code} className="text-sm text-zinc-700 [&_p]:m-0" />
                                    </div>
                                    <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1.5 text-zinc-400 text-xs uppercase tracking-wider font-semibold transition-all">
                                        <Copy size={14} /> Salin
                                    </div>
                                </div>
                            </div>
                        )) : (
                            <div className="p-12 flex flex-col items-center justify-center text-center animate-in fade-in zoom-in-95">
                                <Inbox className="w-8 h-8 text-zinc-200 mb-4" />
                                <h5 className="text-sm font-semibold text-zinc-900 mb-1">Rumus Tidak Ditemukan</h5>
                                <button onClick={() => setSearchTerm("")} className="mt-4 text-xs font-semibold text-blue-600 uppercase hover:underline">Bersihkan</button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default MathGuide;

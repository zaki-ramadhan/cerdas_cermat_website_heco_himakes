import React from "react";
import { cn } from "@/utils/utils";
import { AlertCircle, Calendar, Hash, Clock, FileText } from "lucide-react";

export const AccessCodeForm = ({ formData, setFormData, errors = {} }) => {
    return (
        <div className="space-y-6">
            <div className="space-y-2">
                <label className={cn("text-xs font-semibold uppercase tracking-wider transition-colors flex items-center gap-2", errors.code ? "text-red-600" : "text-zinc-400")}>
                    <Hash size={14} /> Kode Akses <span className="text-red-500">*</span>
                </label>
                <input
                    type="text"
                    value={formData.code || ""}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase().replace(/\s/g, '') })}
                    className={cn(
                        "w-full bg-white border rounded-xl h-12 px-4 text-sm font-bold tracking-widest focus:ring-4 outline-none transition-all shadow-sm",
                        errors.code ? "border-red-500 ring-red-100 ring-4" : "border-zinc-200 focus:ring-zinc-100 focus:border-zinc-400"
                    )}
                    placeholder="CONTOH: HECO2026"
                    required
                />
                {errors.code && (
                    <div className="flex items-center gap-1.5 text-red-600 animate-in slide-in-from-left-1 duration-200">
                        <AlertCircle size={12} />
                        <p className="text-[11px] font-semibold">{errors.code[0]}</p>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <label className={cn("text-xs font-semibold uppercase tracking-wider transition-colors flex items-center gap-2", errors.usage_limit ? "text-red-600" : "text-zinc-400")}>
                        <Hash size={14} /> Limit Penggunaan <span className="text-red-500">*</span>
                    </label>
                    <input
                        type="number"
                        min="0"
                        value={formData.usage_limit || 0}
                        onChange={(e) => setFormData({ ...formData, usage_limit: parseInt(e.target.value) || 0 })}
                        className={cn(
                            "w-full bg-white border rounded-xl h-12 px-4 text-sm font-medium focus:ring-4 outline-none transition-all shadow-sm",
                            errors.usage_limit ? "border-red-500 ring-red-100 ring-4" : "border-zinc-200 focus:ring-zinc-100 focus:border-zinc-400"
                        )}
                    />
                    <p className="text-[10px] text-zinc-400 font-medium px-1">*Isi 0 untuk tidak terbatas</p>
                </div>

                <div className="space-y-2">
                    <label className={cn("text-xs font-semibold uppercase tracking-wider transition-colors flex items-center gap-2", errors.duration ? "text-red-600" : "text-zinc-400")}>
                        <Clock size={14} /> Durasi Ujian (Menit) <span className="text-red-500">*</span>
                    </label>
                    <input
                        type="number"
                        min="1"
                        value={formData.duration || 60}
                        onChange={(e) => setFormData({ ...formData, duration: parseInt(e.target.value) || 1 })}
                        className={cn(
                            "w-full bg-white border rounded-xl h-12 px-4 text-sm font-medium focus:ring-4 outline-none transition-all shadow-sm",
                            errors.duration ? "border-red-500 ring-red-100 ring-4" : "border-zinc-200 focus:ring-zinc-100 focus:border-zinc-400"
                        )}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <label className={cn("text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-2")}>
                        <Calendar size={14} /> Mulai Berlaku
                    </label>
                    <input
                        type="datetime-local"
                        value={formData.start_at || ""}
                        onChange={(e) => setFormData({ ...formData, start_at: e.target.value })}
                        className="w-full bg-white border border-zinc-200 rounded-xl h-12 px-4 text-sm font-medium focus:ring-4 focus:ring-zinc-100 focus:border-zinc-400 outline-none transition-all shadow-sm"
                    />
                </div>

                <div className="space-y-2">
                    <label className={cn("text-xs font-semibold uppercase tracking-wider transition-colors flex items-center gap-2", errors.expires_at ? "text-red-600" : "text-zinc-400")}>
                        <Calendar size={14} /> Berakhir Pada
                    </label>
                    <input
                        type="datetime-local"
                        value={formData.expires_at || ""}
                        onChange={(e) => setFormData({ ...formData, expires_at: e.target.value })}
                        className={cn(
                            "w-full bg-white border rounded-xl h-12 px-4 text-sm font-medium focus:ring-4 outline-none transition-all shadow-sm",
                            errors.expires_at ? "border-red-500 ring-red-100 ring-4" : "border-zinc-200 focus:ring-zinc-100 focus:border-zinc-400"
                        )}
                    />
                    {errors.expires_at && <p className="text-[10px] text-red-600 font-semibold px-1">{errors.expires_at[0]}</p>}
                </div>
            </div>

            <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
                    <FileText size={14} /> Keterangan
                </label>
                <textarea
                    value={formData.description || ""}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full bg-white border border-zinc-200 rounded-xl p-4 text-sm font-medium focus:ring-4 focus:ring-zinc-100 focus:border-zinc-400 outline-none transition-all shadow-sm min-h-[80px] resize-none"
                    placeholder="Contoh: Kode akses untuk gelombang 1..."
                />
            </div>
        </div>
    );
};

export default AccessCodeForm;

import React from "react";
import { cn } from "@/utils/utils";
import { AlertCircle } from "lucide-react";

export const CategoryForm = ({ formData, setFormData, errors = {} }) => {
    return (
        <div className="space-y-5">
            <div className="space-y-2">
                <label className={cn("text-xs font-semibold uppercase tracking-wider transition-colors", errors.name ? "text-red-600" : "text-zinc-400")}>
                    Nama Kategori <span className="text-red-500">*</span>
                </label>
                <input
                    type="text"
                    value={formData.name || ""}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className={cn(
                        "w-full bg-white border rounded-xl h-12 px-4 text-sm font-medium focus:ring-4 outline-none transition-all shadow-sm",
                        errors.name ? "border-red-500 ring-red-100 ring-4" : "border-zinc-200 focus:ring-zinc-100 focus:border-zinc-400"
                    )}
                    placeholder="Contoh: Pengetahuan Umum"
                    required
                />
                {errors.name && (
                    <div className="flex items-center gap-1.5 text-red-600 animate-in slide-in-from-left-1 duration-200">
                        <AlertCircle size={12} />
                        <p className="text-[11px] font-semibold">{errors.name[0]}</p>
                    </div>
                )}
            </div>

            <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Deskripsi</label>
                <textarea
                    value={formData.description || ""}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full bg-white border border-zinc-200 rounded-xl p-4 text-sm font-medium focus:ring-4 focus:ring-zinc-100 focus:border-zinc-400 outline-none transition-all shadow-sm min-h-[120px] resize-none"
                    placeholder="Jelaskan cakupan materi kategori ini..."
                />
            </div>
        </div>
    );
};

export default CategoryForm;

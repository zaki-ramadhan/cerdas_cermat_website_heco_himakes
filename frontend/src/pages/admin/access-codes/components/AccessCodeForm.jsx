import React, { useState } from "react";
import { FormField } from "@/components/FormField";
import { cn } from "@/utils/utils";
import { Info } from "lucide-react";

export const AccessCodeForm = ({ formData, setFormData, errors = {} }) => {
    const [isDurationFocused, setIsDurationFocused] = useState(false);
    const isManuallyActive = !formData.expires_at || new Date(formData.expires_at) > new Date();
    
    const handleStatusChange = (isActive) => {
        if (isActive) {
            const nextWeek = new Date(); nextWeek.setDate(nextWeek.getDate() + 7);
            setFormData({ ...formData, expires_at: nextWeek.toISOString().slice(0, 16) });
        } else {
            const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
            setFormData({ ...formData, expires_at: yesterday.toISOString().slice(0, 16) });
        }
    };

    return (
        <div className="space-y-4">
            <div className="bg-zinc-50 p-3 rounded-lg border border-zinc-200 flex items-center justify-between">
                <span className="text-sm font-bold text-zinc-700">Status Validitas</span>
                <div className="flex items-center gap-2">
                    <button type="button" onClick={() => handleStatusChange(true)} className={cn("px-3 py-1.5 text-xs font-bold rounded-md border transition-all cursor-pointer", isManuallyActive ? "bg-green-100 text-green-700 border-green-200" : "bg-white text-zinc-400 border-zinc-200 hover:bg-zinc-50")}>Aktif</button>
                    <button type="button" onClick={() => handleStatusChange(false)} className={cn("px-3 py-1.5 text-xs font-bold rounded-md border transition-all cursor-pointer", !isManuallyActive ? "bg-red-100 text-red-700 border-red-200" : "bg-white text-zinc-400 border-zinc-200 hover:bg-zinc-50")}>Nonaktif</button>
                </div>
            </div>
            <FormField label="Kode Akses" value={formData.code || ""} className="font-mono uppercase tracking-widest h-11" placeholder="TOKEN-2026" onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })} error={errors.code} required />
            <div className="grid grid-cols-1 gap-4">
                <div className="space-y-1">
                    <FormField 
                        label="Durasi Ujian (Menit)" 
                        type="number" 
                        value={formData.duration || 60} 
                        min="1" 
                        onFocus={() => setIsDurationFocused(true)}
                        onBlur={() => setIsDurationFocused(false)}
                        onChange={(e) => setFormData({ ...formData, duration: e.target.value })} 
                        error={errors.duration} 
                        required 
                        className="h-11" 
                    />
                    {isDurationFocused && (
                        <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-100 rounded-xl animate-in fade-in slide-in-from-top-2 duration-300 mt-2">
                            <Info size={18} className="text-amber-600 mt-0.5 shrink-0" />
                            <p className="text-[11px] md:text-xs text-amber-800 leading-relaxed font-medium">
                                <strong className="block mb-0.5 text-amber-900">Perhatian:</strong> 
                                Durasi yang Anda masukkan akan menjadi batas waktu pengerjaan ujian (dalam menit) bagi setiap peserta yang menggunakan kode akses ini.
                            </p>
                        </div>
                    )}
                </div>
                <FormField label="Limit Penggunaan" type="number" value={formData.usage_limit || 0} min="0" placeholder="0 = Tak terbatas" onChange={(e) => setFormData({ ...formData, usage_limit: e.target.value })} error={errors.usage_limit} required className="h-11" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField label="Mulai Berlaku" type="datetime-local" value={formData.start_at || ""} onChange={(e) => setFormData({ ...formData, start_at: e.target.value })} error={errors.start_at} className="h-11" />
                <FormField label="Berakhir" type="datetime-local" value={formData.expires_at || ""} onChange={(e) => setFormData({ ...formData, expires_at: e.target.value })} error={errors.expires_at} disabled={!isManuallyActive} className="h-11" />
            </div>
        </div>
    );
};

export default AccessCodeForm;

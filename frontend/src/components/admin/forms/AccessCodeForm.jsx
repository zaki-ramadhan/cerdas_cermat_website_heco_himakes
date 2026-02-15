import React from "react";
import { FormField } from "@/components/FormField";
import { cn } from "@/utils/utils";

export const AccessCodeForm = ({ formData, setFormData, errors = {} }) => {
    const isManuallyActive = !formData.expires_at || new Date(formData.expires_at) > new Date();

    const handleStatusChange = (isActive) => {
        const date = new Date();
        if (isActive) {
            date.setDate(date.getDate() + 7);
        } else {
            date.setDate(date.getDate() - 1);
        }
        setFormData({ ...formData, expires_at: date.toISOString().slice(0, 16) });
    };

    return (
        <div className="space-y-4">
            <div className="bg-zinc-50 p-3 rounded-lg border border-zinc-200 flex items-center justify-between">
                <span className="text-sm font-bold text-zinc-700">Status Validitas</span>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => handleStatusChange(true)}
                        className={cn("px-3 py-1.5 text-xs font-bold rounded-md border", isManuallyActive ? "bg-green-100 text-green-700 border-green-200" : "bg-white text-zinc-400 border-zinc-200")}
                    >Aktif</button>
                    <button
                        type="button"
                        onClick={() => handleStatusChange(false)}
                        className={cn("px-3 py-1.5 text-xs font-bold rounded-md border", !isManuallyActive ? "bg-red-100 text-red-700 border-red-200" : "bg-white text-zinc-400 border-zinc-200")}
                    >Nonaktif</button>
                </div>
            </div>

            <FormField
                label="Kode Akses"
                value={formData.code || ""}
                className="font-mono uppercase tracking-widest h-11"
                placeholder="TOKEN-2026"
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                error={errors.code}
                required
            />
            <div className="grid grid-cols-1 gap-4">
                <FormField
                    label="Durasi (Menit)"
                    type="number"
                    value={formData.duration || 60}
                    min="1" max="1440"
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    error={errors.duration}
                    required
                    className="h-11"
                />
                <FormField
                    label="Limit Penggunaan"
                    type="number"
                    value={formData.usage_limit || 0}
                    min="0" max="10000"
                    placeholder="0 = Tak terbatas"
                    onChange={(e) => setFormData({ ...formData, usage_limit: e.target.value })}
                    error={errors.usage_limit}
                    required
                    className="h-11"
                />
            </div>
            <div className="grid grid-cols-1 gap-4">
                <FormField
                    label="Mulai Berlaku"
                    type="datetime-local"
                    value={formData.start_at || ""}
                    onChange={(e) => setFormData({ ...formData, start_at: e.target.value })}
                    error={errors.start_at}
                    className="h-11"
                />
                <FormField
                    label="Berakhir"
                    type="datetime-local"
                    value={formData.expires_at || ""}
                    onChange={(e) => setFormData({ ...formData, expires_at: e.target.value })}
                    error={errors.expires_at}
                    disabled={!isManuallyActive}
                    className="h-11"
                />
            </div>
        </div>
    );
};

export default AccessCodeForm;

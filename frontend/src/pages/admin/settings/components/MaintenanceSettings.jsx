import React from "react";
import { Wrench, Clock, BellRing, Loader2 } from "lucide-react";
import { Card, CardHeader, CardContent } from "@/components/ui";
import { cn } from "@/utils/utils";

const MaintenanceSettings = ({ settings, onToggle, onUpdateText, loading, updatingKey = null }) => {
    const isToggleUpdating = updatingKey === "is_maintenance_mode";
    const isDurationUpdating = updatingKey === "maintenance_duration";
    const isCountdownUpdating = updatingKey === "maintenance_countdown";

    return (
        <Card className="border-zinc-200 overflow-hidden shadow-sm">
            <CardHeader className="bg-red-50/30 border-b border-red-100 flex flex-row items-center gap-3 py-4">
                <div className="p-2.5 bg-red-100 text-red-600 rounded-lg"><Wrench size={22} /></div>
                <div>
                    <h2 className="text-sm sm:text-base font-bold text-zinc-900">Mode Pemeliharaan Sistem</h2>
                    <p className="text-[11px] sm:text-xs text-zinc-500 font-medium capitalize mt-0.5">Pengaturan jeda layanan dan penguncian akses peserta</p>
                </div>
            </CardHeader>
            <CardContent className="p-6 space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                    <div className="flex-1 space-y-1.5">
                        <p className="text-base font-semibold text-zinc-900">Status Pemeliharaan Global</p>
                        <p className="text-sm text-zinc-500 leading-relaxed max-w-md">Batasi akses aplikasi secara global untuk keperluan pembaruan atau perbaikan teknis sistem.</p>
                        {isToggleUpdating ? (
                            <div className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-500">
                                <Loader2 size={14} className="animate-spin" />
                                Menyimpan perubahan...
                            </div>
                        ) : null}
                    </div>
                    <button 
                        onClick={onToggle} 
                        disabled={loading} 
                        className={cn(
                            "relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:cursor-wait disabled:opacity-60", 
                            settings.is_maintenance_mode ? "bg-red-600" : "bg-zinc-200"
                        )}
                    >
                        <span className={cn(
                            "flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-lg transition-transform", 
                            settings.is_maintenance_mode ? "translate-x-7" : "translate-x-1"
                        )}>
                            {isToggleUpdating ? <Loader2 size={12} className="animate-spin text-zinc-500" /> : null}
                        </span>
                    </button>
                </div>

                <div className="pt-6 border-t border-red-50 grid grid-cols-1 sm:grid-cols-2 gap-8">
                    <div className="space-y-3">
                        <div className="flex items-center gap-2 text-zinc-400">
                            <Clock size={14} />
                            <label className="text-[10px] font-bold uppercase tracking-widest">Estimasi Downtime</label>
                            {isDurationUpdating ? <Loader2 size={12} className="animate-spin text-zinc-400" /> : null}
                        </div>
                        <input 
                            type="text" 
                            key={`maintenance-duration-${settings.maintenance_duration || ""}`}
                            className="w-full h-11 px-4 rounded-xl border border-zinc-200 text-sm focus:border-red-500 focus:ring-1 focus:ring-red-100 outline-none transition-all" 
                            placeholder="Contoh: 15-30 Menit" 
                            defaultValue={settings.maintenance_duration || ""}
                            onBlur={(e) => onUpdateText('maintenance_duration', e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
                        />
                        <p className="text-[11px] text-zinc-500 leading-relaxed font-medium">Informasi estimasi yang akan ditampilkan pada layar pemeliharaan peserta dan isi email notifikasi.</p>
                    </div>
                    <div className="space-y-3">
                        <div className="flex items-center gap-2 text-zinc-400">
                            <Clock size={14} />
                            <label className="text-[10px] font-bold uppercase tracking-widest">Jeda Peringatan (Detik)</label>
                            {isCountdownUpdating ? <Loader2 size={12} className="animate-spin text-zinc-400" /> : null}
                        </div>
                        <input 
                            type="number" 
                            key={`maintenance-countdown-${settings.maintenance_countdown ?? 60}`}
                            className="w-full h-11 px-4 rounded-xl border border-zinc-200 text-sm focus:border-red-500 focus:ring-1 focus:ring-red-100 outline-none transition-all" 
                            placeholder="60" 
                            defaultValue={settings.maintenance_countdown || 60}
                            onBlur={(e) => onUpdateText('maintenance_countdown', parseInt(e.target.value, 10) || 0)}
                            onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
                        />
                        <p className="text-[11px] text-zinc-500 leading-relaxed font-medium">Hitung mundur otomatis sebelum layar peserta dikunci. Berikan waktu peserta (misal: 60s) agar tidak kaget.</p>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

export default MaintenanceSettings;

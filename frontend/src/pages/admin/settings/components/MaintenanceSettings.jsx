import React from "react";
import { ShieldCheck, Clock, BellRing } from "lucide-react";
import { Card, CardHeader, CardContent } from "@/components/ui";
import { cn } from "@/utils/utils";

const MaintenanceSettings = ({ settings, setSettings, onToggle, loading }) => {
    return (
        <Card className="border-zinc-200 overflow-hidden shadow-sm">
            <CardHeader className="bg-red-50/30 border-b border-red-100 flex flex-row items-center gap-3 py-4">
                <div className="p-2.5 bg-red-100 text-red-600 rounded-lg"><ShieldCheck size={22} /></div>
                <div><h2 className="text-sm sm:text-base font-bold text-zinc-900">Mode Pemeliharaan (Maintenance)</h2></div>
            </CardHeader>
            <CardContent className="p-6 space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                    <div className="flex-1 space-y-1.5">
                        <p className="text-base font-bold text-zinc-900">Status Global Maintenance</p>
                        <p className="text-sm text-zinc-500 leading-relaxed max-w-md">Aktifkan ini untuk memblokir seluruh aktivitas peserta sementara sistem diperbaiki.</p>
                    </div>
                    <button 
                        onClick={onToggle} 
                        disabled={loading} 
                        className={cn(
                            "relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors cursor-pointer", 
                            settings.is_maintenance_mode ? "bg-red-600" : "bg-zinc-200"
                        )}
                    >
                        <span className={cn(
                            "block h-6 w-6 rounded-full bg-white shadow-lg transition-transform", 
                            settings.is_maintenance_mode ? "translate-x-7" : "translate-x-1"
                        )} />
                    </button>
                </div>

                <div className="pt-6 border-t border-red-50 grid grid-cols-1 sm:grid-cols-2 gap-8">
                    <div className="space-y-3">
                        <div className="flex items-center gap-2 text-zinc-400">
                            <Clock size={14} />
                            <label className="text-[10px] font-bold uppercase tracking-widest">Estimasi Downtime (Teks)</label>
                        </div>
                        <input 
                            type="text" 
                            className="w-full h-11 px-4 rounded-xl border border-zinc-200 text-sm focus:border-red-500 focus:ring-1 focus:ring-red-100 outline-none transition-all" 
                            placeholder="Contoh: 15-30 Menit" 
                            value={settings.maintenance_duration} 
                            onChange={(e) => setSettings(prev => ({ ...prev, maintenance_duration: e.target.value }))} 
                        />
                        <p className="text-[11px] text-zinc-500 leading-relaxed font-medium">Informasi pasif (estimasi) yang akan ditampilkan di layar maintenance peserta dan isi email notifikasi.</p>
                    </div>
                    <div className="space-y-3">
                        <div className="flex items-center gap-2 text-zinc-400">
                            <BellRing size={14} />
                            <label className="text-[10px] font-bold uppercase tracking-widest">Jeda Peringatan (Detik)</label>
                        </div>
                        <input 
                            type="number" 
                            className="w-full h-11 px-4 rounded-xl border border-zinc-200 text-sm focus:border-red-500 focus:ring-1 focus:ring-red-100 outline-none transition-all" 
                            placeholder="60" 
                            value={settings.maintenance_countdown} 
                            onChange={(e) => setSettings(prev => ({ ...prev, maintenance_countdown: parseInt(e.target.value) || 0 }))} 
                        />
                        <p className="text-[11px] text-zinc-500 leading-relaxed font-medium">Hitung mundur otomatis sebelum layar peserta dikunci. Berikan waktu peserta (misal: 60s) agar tidak kaget.</p>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

export default MaintenanceSettings;

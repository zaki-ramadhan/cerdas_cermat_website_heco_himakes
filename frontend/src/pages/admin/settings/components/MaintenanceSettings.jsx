import React, { useState, useEffect } from "react";
import { Wrench, Clock, BellRing } from "lucide-react";
import { Card, CardHeader, CardContent } from "@/components/ui";
import { cn } from "@/utils/utils";

const MaintenanceSettings = ({ settings, onToggle, onUpdateText, loading }) => {
    const [duration, setDuration] = useState(settings.maintenance_duration || "");
    const [countdown, setCountdown] = useState(settings.maintenance_countdown || 60);

    useEffect(() => {
        setDuration(settings.maintenance_duration || "");
        setCountdown(settings.maintenance_countdown || 60);
    }, [settings.maintenance_duration, settings.maintenance_countdown]);

    return (
        <Card className="border-zinc-200 overflow-hidden shadow-sm">
            <CardHeader className="bg-red-50/30 border-b border-red-100 flex flex-row items-center gap-3 py-4">
                <div className="p-2.5 bg-red-100 text-red-600 rounded-lg"><Wrench size={22} /></div>
                <div>
                    <h2 className="text-sm sm:text-base font-bold text-zinc-900">Mode Pemeliharaan (Maintenance)</h2>
                    <p className="text-[11px] sm:text-xs text-zinc-500 font-medium capitalize mt-0.5">Konfigurasi Hibernasi Sistem</p>
                </div>
            </CardHeader>
            <CardContent className="p-6 space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                    <div className="flex-1 space-y-1.5">
                        <p className="text-base font-semibold text-zinc-900">Status Global Maintenance</p>
                        <p className="text-sm text-zinc-500 leading-relaxed max-w-md">Batasi akses aplikasi secara global untuk keperluan pembaruan atau perbaikan teknis sistem.</p>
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
                            <label className="text-[10px] font-bold uppercase tracking-widest">Estimasi Downtime</label>
                        </div>
                        <input 
                            type="text" 
                            className="w-full h-11 px-4 rounded-xl border border-zinc-200 text-sm focus:border-red-500 focus:ring-1 focus:ring-red-100 outline-none transition-all" 
                            placeholder="Contoh: 15-30 Menit" 
                            value={duration} 
                            onChange={(e) => setDuration(e.target.value)}
                            onBlur={() => onUpdateText('maintenance_duration', duration)}
                            onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
                        />
                        <p className="text-[11px] text-zinc-500 leading-relaxed font-medium">Informasi pasif (estimasi) yang akan ditampilkan di layar maintenance peserta dan isi email notifikasi.</p>
                    </div>
                    <div className="space-y-3">
                        <div className="flex items-center gap-2 text-zinc-400">
                            <Clock size={14} />
                            <label className="text-[10px] font-bold uppercase tracking-widest">Jeda Peringatan (Detik)</label>
                        </div>
                        <input 
                            type="number" 
                            className="w-full h-11 px-4 rounded-xl border border-zinc-200 text-sm focus:border-red-500 focus:ring-1 focus:ring-red-100 outline-none transition-all" 
                            placeholder="60" 
                            value={countdown} 
                            onChange={(e) => setCountdown(parseInt(e.target.value) || 0)}
                            onBlur={() => onUpdateText('maintenance_countdown', parseInt(countdown) || 0)}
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
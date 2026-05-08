import React, { useEffect, useMemo, useState } from "react";
import { CalendarClock, Plus, Trash2, Save, Loader2 } from "lucide-react";
import { Card, CardHeader, CardContent, Button } from "@/components/ui";
import { cn } from "@/utils/utils";

const normalizeWindows = (val) => {
    if (!Array.isArray(val)) return [];
    return val
        .filter(Boolean)
        .map((w) => ({
            label: w.label || "",
            start_at: w.start_at || "",
            end_at: w.end_at || ""
        }));
};

const ExamScheduleSettings = ({ settings, onSave, loading, isUpdating = false }) => {
    const initial = useMemo(() => normalizeWindows(settings.exam_time_windows), [settings.exam_time_windows]);
    const [windows, setWindows] = useState(initial);
    useEffect(() => {
        const t = setTimeout(() => setWindows(initial), 0);
        return () => clearTimeout(t);
    }, [initial]);

    const addWindow = () => {
        setWindows((prev) => ([
            ...prev,
            { label: `Sesi ${prev.length + 1}`, start_at: "", end_at: "" }
        ]));
    };

    const update = (idx, key, value) => {
        setWindows((prev) => {
            const next = [...prev];
            next[idx] = { ...next[idx], [key]: value };
            return next;
        });
    };

    const remove = (idx) => setWindows((prev) => prev.filter((_, i) => i !== idx));

    const handleSave = () => {
        onSave?.("exam_time_windows", windows);
    };

    return (
        <Card className="border-zinc-200 overflow-hidden shadow-sm">
            <CardHeader className="bg-blue-50/30 border-b border-blue-100 flex flex-row items-center gap-3 py-4">
                <div className="p-2.5 bg-blue-100 text-blue-700 rounded-lg"><CalendarClock size={22} /></div>
                <div className="flex-1">
                    <h2 className="text-sm sm:text-base font-bold text-zinc-900">Jadwal Sesi Ujian</h2>
                    <p className="text-[11px] sm:text-xs text-zinc-500 font-medium mt-0.5">
                        Ujian hanya dapat dimulai pada rentang waktu sesi yang aktif.
                    </p>
                </div>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={addWindow}
                    disabled={loading}
                    className="rounded-lg"
                >
                    {loading && !isUpdating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />} Tambah
                </Button>
            </CardHeader>

            <CardContent className="p-6 space-y-4">
                {windows.length === 0 ? (
                    <div className="text-sm text-zinc-500 bg-zinc-50 border border-zinc-200 rounded-xl p-4">
                        Tidak ada sesi terjadwal. Jika kosong, ujian mengikuti toggle <strong>Akses Ujian</strong> seperti biasa.
                    </div>
                ) : (
                    <div className="space-y-3">
                        {windows.map((w, idx) => (
                            <div key={idx} className="bg-white border border-zinc-200 rounded-xl p-4 space-y-3">
                                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                                    <input
                                        type="text"
                                        value={w.label}
                                        onChange={(e) => update(idx, "label", e.target.value)}
                                        placeholder="Nama sesi (opsional)"
                                        className="flex-1 h-10 px-3 rounded-lg border border-zinc-200 text-sm focus:ring-4 focus:ring-blue-500/5 focus:border-blue-400 outline-none"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => remove(idx)}
                                        className={cn(
                                            "h-10 px-3 rounded-lg border text-sm font-semibold flex items-center gap-2",
                                            "border-red-200 text-red-600 hover:bg-red-50"
                                        )}
                                    >
                                        <Trash2 className="w-4 h-4" /> Hapus
                                    </button>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="space-y-1">
                                        <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Mulai</div>
                                        <input
                                            type="datetime-local"
                                            value={w.start_at}
                                            onChange={(e) => update(idx, "start_at", e.target.value)}
                                            className="w-full h-10 px-3 rounded-lg border border-zinc-200 text-sm focus:ring-4 focus:ring-blue-500/5 focus:border-blue-400 outline-none"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Selesai</div>
                                        <input
                                            type="datetime-local"
                                            value={w.end_at}
                                            onChange={(e) => update(idx, "end_at", e.target.value)}
                                            className="w-full h-10 px-3 rounded-lg border border-zinc-200 text-sm focus:ring-4 focus:ring-blue-500/5 focus:border-blue-400 outline-none"
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <div className="pt-2 flex justify-end">
                    <Button onClick={handleSave} disabled={loading} className="rounded-lg">
                        {isUpdating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />} Simpan Jadwal
                    </Button>
                </div>
                <p className="text-[11px] text-zinc-500 leading-relaxed">
                    Catatan: waktu dianggap WIB (Asia/Jakarta). Di luar sesi, peserta tidak bisa memulai ujian meskipun toggle Akses Ujian aktif.
                </p>
            </CardContent>
        </Card>
    );
};

export default ExamScheduleSettings;

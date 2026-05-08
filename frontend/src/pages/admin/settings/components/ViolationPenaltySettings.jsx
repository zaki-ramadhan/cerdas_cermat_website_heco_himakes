import React, { useEffect, useMemo, useState } from "react";
import { ShieldAlert, Save, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, Button } from "@/components/ui";

const fallbackDefinitions = [
    {
        event_type: "tab_switch",
        label: "Berpindah Tab",
        description: "Potongan nilai saat peserta berpindah dari tab ujian.",
        default_points: 15,
    },
    {
        event_type: "window_blur",
        label: "Fokus Jendela Hilang",
        description: "Potongan nilai saat fokus browser berpindah ke aplikasi atau jendela lain.",
        default_points: 15,
    },
    {
        event_type: "fullscreen_exit",
        label: "Keluar Fullscreen",
        description: "Potongan nilai saat peserta keluar dari mode layar penuh.",
        default_points: 20,
    },
    {
        event_type: "low_light",
        label: "Pencahayaan Kurang",
        description: "Potongan opsional untuk kondisi pencahayaan yang tidak memadai.",
        default_points: 0,
    },
];

const normalizePenalties = (definitions, penalties) =>
    definitions.reduce((acc, item) => {
        const rawValue = penalties?.[item.event_type];
        acc[item.event_type] = Number.isFinite(Number(rawValue))
            ? Math.max(0, Number(rawValue))
            : item.default_points;
        return acc;
    }, {});

const ViolationPenaltySettings = ({ settings, onSave, loading, isUpdating = false }) => {
    const definitions = useMemo(() => (
        Array.isArray(settings.violation_penalty_definitions) && settings.violation_penalty_definitions.length > 0
            ? settings.violation_penalty_definitions
            : fallbackDefinitions
    ), [settings.violation_penalty_definitions]);

    const initialPenalties = useMemo(
        () => normalizePenalties(definitions, settings.violation_penalties),
        [definitions, settings.violation_penalties]
    );

    const [penalties, setPenalties] = useState(initialPenalties);

    useEffect(() => {
        setPenalties(initialPenalties);
    }, [initialPenalties]);

    const updatePenalty = (eventType, value) => {
        const nextValue = value === "" ? 0 : Math.max(0, Number(value) || 0);
        setPenalties((prev) => ({ ...prev, [eventType]: nextValue }));
    };

    const handleSave = () => {
        onSave?.("violation_penalties", penalties);
    };

    return (
        <Card className="border-amber-200 overflow-hidden shadow-sm">
            <CardHeader className="bg-amber-50/40 border-b border-amber-100 flex flex-row items-center gap-3 py-4">
                <div className="p-2.5 bg-amber-100 text-amber-700 rounded-lg"><ShieldAlert size={22} /></div>
                <div className="flex-1">
                    <h2 className="text-sm sm:text-base font-bold text-zinc-900">Penalti Pelanggaran</h2>
                    <p className="text-[11px] sm:text-xs text-zinc-500 font-medium mt-0.5">
                        Atur potongan nilai akhir untuk tiap jenis pelanggaran yang tidak langsung diskualifikasi.
                    </p>
                </div>
            </CardHeader>

            <CardContent className="p-6 space-y-4">
                <div className="grid gap-3">
                    {definitions.map((item) => (
                        <div key={item.event_type} className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_140px] gap-3 items-center rounded-xl border border-zinc-200 bg-white p-4">
                            <div>
                                <div className="text-sm font-semibold text-zinc-900">{item.label}</div>
                                <p className="mt-1 text-xs leading-relaxed text-zinc-500">{item.description}</p>
                            </div>
                            <label className="space-y-1">
                                <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Potongan Poin</div>
                                <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    value={penalties[item.event_type] ?? 0}
                                    onChange={(e) => updatePenalty(item.event_type, e.target.value)}
                                    className="w-full h-10 px-3 rounded-lg border border-zinc-200 text-sm text-right focus:ring-4 focus:ring-amber-500/5 focus:border-amber-400 outline-none"
                                />
                            </label>
                        </div>
                    ))}
                </div>

                <div className="rounded-xl border border-dashed border-amber-200 bg-amber-50/50 p-4 text-[11px] leading-relaxed text-zinc-600">
                    Nilai akhir dihitung dengan rumus <strong>max(0, nilai mentah - total penalti)</strong>. Peserta yang sudah berstatus
                    <strong> diskualifikasi</strong> tetap akan mendapatkan nilai akhir <strong>0</strong>. Pengaturan ini dibekukan saat sesi ujian dimulai,
                    dan tidak bisa diubah selama masih ada peserta yang sedang mengerjakan ujian.
                </div>

                <div className="pt-2 flex justify-end">
                    <Button onClick={handleSave} disabled={loading} className="rounded-lg">
                        {isUpdating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />} Simpan Penalti
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
};

export default ViolationPenaltySettings;

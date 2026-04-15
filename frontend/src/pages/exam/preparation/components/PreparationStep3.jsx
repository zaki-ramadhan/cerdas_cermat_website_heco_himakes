import React from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Card, CardContent, Button } from '@/components/ui';
import { EXAM_PREPARATION_RULES } from '@/utils/examRules';
import {
    participantMicroLabelClass,
    participantNumberBadgeClass,
} from '@/utils/participantTypography';

const PreparationStep3 = ({
    examDetails, agreed, setAgreed, readTimer, loading, onStart, isSimulation, simulationProctoringEnabled
}) => {
    const simulationNotice = !isSimulation
        ? null
        : simulationProctoringEnabled
            ? 'Anda sedang menjalankan simulasi QA. Deteksi pelanggaran, lock modal, dan bukti simulasi akan diuji seperti sesi peserta.'
            : 'Anda sedang menjalankan simulasi aman. Pengawasan formal tidak dijalankan dan kamera hanya dipakai sebagai preview.';

    return (
        <div className="w-full max-w-2xl z-10">
            <Card className="border border-red-100 shadow-sm bg-white overflow-hidden">
                <div className="px-6 py-4 border-b border-red-50 bg-red-50/30 flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 text-red-600" />
                    <h2 className="text-sm font-bold text-red-700">Tata Tertib Pelaksanaan Ujian</h2>
                </div>
                <CardContent className="p-6 space-y-5">
                    <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
                        <div className="text-center space-y-1">
                            <p className={`${participantMicroLabelClass} text-slate-400`}>Waktu Pengerjaan</p>
                            <p className="text-lg font-bold text-slate-700">{examDetails?.duration ?? 0} Menit</p>
                        </div>
                        <div className="text-center border-l border-slate-200 space-y-1">
                            <p className={`${participantMicroLabelClass} text-slate-400`}>Total Pertanyaan</p>
                            <p className="text-lg font-bold text-slate-700">{examDetails?.questions_count ?? 0} Soal</p>
                        </div>
                    </div>
                    <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
                        <p className="font-semibold text-slate-800">Mohon perhatikan poin-poin kritis berikut beserta konsekuensi sistemnya sebelum memulai:</p>
                        {simulationNotice && (
                            <div className={`rounded-xl border px-4 py-3 text-xs font-medium leading-relaxed ${simulationProctoringEnabled ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
                                {simulationNotice}
                            </div>
                        )}
                        <ul className="space-y-2.5">
                            {EXAM_PREPARATION_RULES.map((rule, index) => (
                                <li key={rule.id} className="flex gap-3">
                                    <span className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center ${participantNumberBadgeClass} ${rule.tone === 'danger' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                                        {index + 1}
                                    </span>
                                    <span className="text-slate-700">
                                        <strong>{rule.title}:</strong> {rule.description}
                                    </span>
                                </li>
                            ))}
                            <li className="flex gap-3">
                                <span className={`flex-shrink-0 w-5 h-5 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center ${participantNumberBadgeClass}`}>
                                    {EXAM_PREPARATION_RULES.length + 1}
                                </span>
                                <span className="text-slate-700">
                                    <strong>Penentuan Peringkat:</strong> Jika terdapat skor yang sama, peserta dengan <strong>durasi pengerjaan tercepat</strong> akan menempati peringkat yang lebih tinggi.
                                </span>
                            </li>
                            <li className="flex gap-3">
                                <span className={`flex-shrink-0 w-5 h-5 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center ${participantNumberBadgeClass}`}>
                                    {EXAM_PREPARATION_RULES.length + 2}
                                </span>
                                <span className="text-slate-700">
                                    <strong>Sesi Tunggal:</strong> Satu akun hanya dapat dibuka di <strong>satu tab/perangkat</strong>. Sesi baru akan otomatis memutus sesi yang sedang berjalan.
                                </span>
                            </li>
                        </ul>
                    </div>
                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 flex items-start gap-3">
                        <div className="mt-0.5">
                            <input
                                type="checkbox"
                                id="agree"
                                className="w-4 h-4 rounded border-blue-300 text-blue-600 focus:ring-blue-500"
                                checked={agreed}
                                onChange={(e) => setAgreed(e.target.checked)}
                            />
                        </div>
                        <label htmlFor="agree" className="text-xs text-blue-800 font-medium leading-tight cursor-pointer">
                            Saya mengerti bahwa ujian ini diawasi secara elektronik dan saya setuju untuk mematuhi semua tata tertib yang berlaku. Saya memahami bahwa sesi dapat didiskualifikasi atau diselesaikan otomatis oleh sistem sesuai pelanggaran maupun kondisi teknis yang diatur.
                        </label>
                    </div>
                    <div className="pt-2">
                        <Button
                            className="w-full h-12 bg-slate-700 hover:bg-slate-800 text-white font-semibold rounded-lg shadow-sm transition-all disabled:opacity-50 disabled:bg-slate-300 cursor-pointer active:scale-[0.98]"
                            onClick={onStart}
                            disabled={loading || !agreed || readTimer > 0}
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="animate-spin mr-2 w-4 h-4" />
                                    <span>Menyiapkan...</span>
                                </>
                            ) : readTimer > 0 ? `Baca Aturan (${readTimer}s)` : 'Mulai Ujian Sekarang'}
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

export default PreparationStep3;

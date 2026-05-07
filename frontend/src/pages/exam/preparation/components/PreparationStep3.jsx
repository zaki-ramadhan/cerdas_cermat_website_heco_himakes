import React from 'react';
import { AlertCircle, Clock3, Loader2, Mail, Monitor, ShieldAlert } from 'lucide-react';
import { Card, CardContent, Button } from '@/components/ui';
import { EXAM_PREPARATION_RULES } from '@/utils/examRules';
import {
    participantMicroLabelClass,
    participantNumberBadgeClass,
} from '@/utils/participantTypography';

const PREPARATION_HIGHLIGHTS = [
    {
        id: 'screen-share',
        title: 'Bagikan Seluruh Layar',
        description: 'Pilih Entire Screen atau Seluruh Layar. Tab atau jendela tertentu tidak dianggap sah.',
        Icon: Monitor,
        tone: 'danger',
    },
    {
        id: 'violations',
        title: '3 Pelanggaran = Diskualifikasi',
        description: 'Keluar fullscreen, pindah tab, atau kehilangan fokus akan tercatat sebagai pelanggaran formal.',
        Icon: ShieldAlert,
        tone: 'danger',
    },
    {
        id: 'timer',
        title: 'Timer Tetap Berjalan',
        description: 'Gangguan koneksi atau kondisi teknis tidak menghentikan timer ujian secara otomatis.',
        Icon: Clock3,
        tone: 'info',
    },
    {
        id: 'results',
        title: 'Hasil Dikirim ke Email',
        description: 'Status akhir dan informasi nilai resmi akan dibagikan setelah verifikasi panitia selesai.',
        Icon: Mail,
        tone: 'info',
    },
];

const HIGHLIGHT_TONE_CLASS = {
    danger: {
        card: 'border-red-100 bg-red-50/80',
        icon: 'border-red-100 bg-white text-red-600',
    },
    info: {
        card: 'border-blue-100 bg-blue-50/80',
        icon: 'border-blue-100 bg-white text-blue-600',
    },
};

const PreparationHighlightCard = ({ item }) => {
    const tone = HIGHLIGHT_TONE_CLASS[item.tone] || HIGHLIGHT_TONE_CLASS.info;

    return (
        <div className={`rounded-2xl border p-4 space-y-3 ${tone.card}`}>
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${tone.icon}`}>
                <item.Icon className="w-4 h-4" />
            </div>
            <div className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.description}</p>
            </div>
        </div>
    );
};

const PreparationStep3 = ({
    examDetails, agreed, setAgreed, readTimer, loading, onStart, isSimulation, simulationProctoringEnabled, isMobileDevice
}) => {
    const simulationNotice = !isSimulation
        ? null
        : simulationProctoringEnabled
            ? 'Anda sedang menjalankan simulasi QA. Deteksi pelanggaran, lock modal, dan bukti simulasi akan diuji seperti sesi peserta.'
            : 'Anda sedang menjalankan simulasi aman. Pengawasan formal tidak dijalankan dan kamera hanya dipakai sebagai preview.';
    const isMobileLimited = !!isMobileDevice;
    const preparationRules = EXAM_PREPARATION_RULES.map((rule) => {
        if (!isMobileLimited) return rule;

        if (rule.id === 'fullscreen') {
            return {
                ...rule,
                description: 'Browser mobile tidak selalu menyediakan fullscreen yang stabil. Namun Anda tetap wajib menjaga aplikasi ujian tetap aktif dan tidak berpindah ke aplikasi lain.',
            };
        }

        if (rule.id === 'screen-share') {
            return {
                ...rule,
                title: 'Pengawasan Mobile Terbatas',
                description: 'Mode mobile tidak memakai screen sharing penuh. Sistem akan mengandalkan kamera, mikrofon, snapshot, dan rekaman singkat perangkat sebagai bukti audit.',
            };
        }

        if (rule.id === 'screen-share-continuity') {
            return {
                ...rule,
                title: 'Kamera dan Mikrofon Tidak Boleh Terputus',
                description: 'Kamera dan mikrofon harus tetap aktif. Jika izin dicabut, browser ditutup, atau aplikasi berpindah, sistem dapat menandai sesi sebagai pelanggaran.',
            };
        }

        return rule;
    });

    const preparationHighlights = PREPARATION_HIGHLIGHTS.map((item) => {
        if (!isMobileLimited) return item;

        if (item.id === 'screen-share') {
            return {
                ...item,
                title: 'Mode Mobile Terbatas',
                description: 'Pengawasan dilakukan lewat kamera, mikrofon, snapshot, dan rekaman singkat. Bukti layar tidak sekuat mode desktop.',
            };
        }

        return item;
    });

    return (
        <div className="w-full max-w-5xl z-10">
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-5 items-start">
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
                            {isMobileLimited && (
                                <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs font-medium leading-relaxed text-blue-800">
                                    Anda memulai ujian dari perangkat mobile. Pengawasan tetap aktif, tetapi berada pada mode terbatas dan tidak setara dengan screen sharing penuh di desktop.
                                </div>
                            )}
                            <ul className="space-y-2.5">
                                {preparationRules.map((rule, index) => (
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
                                        <strong>Penentuan Peringkat:</strong> Jika terdapat skor yang sama, peserta yang <strong>menyelesaikan ujian lebih awal</strong> akan menempati peringkat yang lebih tinggi.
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
                                className="w-full h-12 bg-slate-700 hover:bg-slate-800 text-white font-semibold rounded-lg shadow-sm transition-all disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none disabled:cursor-not-allowed enabled:active:scale-[0.98]"
                                onClick={onStart}
                                disabled={loading || !agreed || readTimer > 0}
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="animate-spin mr-2 w-4 h-4" />
                                        <span>Menyiapkan...</span>
                                    </>
                                ) : readTimer > 0 ? `Baca Aturan (${readTimer}s)` : isMobileLimited ? 'Mulai Ujian Mode Mobile' : 'Mulai Ujian Sekarang'}
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                <div className="space-y-4 xl:sticky xl:top-6">
                    <Card className="border border-slate-200 shadow-sm bg-white overflow-hidden">
                        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/70">
                            <p className={`text-slate-400 ${participantMicroLabelClass}`}>Ringkasan Cepat</p>
                            <h3 className="mt-1 text-base font-bold text-slate-900">Yang paling penting sebelum mulai</h3>
                            <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
                                Panel ini hanya ringkasan. Tata tertib utama di sebelah tetap menjadi acuan penuh.
                            </p>
                        </div>
                        <CardContent className="p-4 space-y-3">
                            {preparationHighlights.map((item) => (
                                <PreparationHighlightCard key={item.id} item={item} />
                            ))}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default PreparationStep3;

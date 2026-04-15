import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Mail, ShieldAlert, XCircle } from 'lucide-react';

import { Card } from '@/components/ui';
import { cn } from '@/utils/utils';
import NavActions from '@/components/NavActions';
import PublicLayout from '@/components/PublicLayout';

const ExamFinished = () => {
    const [results] = React.useState(() => {
        const stored = localStorage.getItem('exam_result_details');
        if (!stored) return null;
        try {
            return JSON.parse(stored);
        } catch (e) {
            return null;
        }
    });
    const isCheated = results?.status === 'cheated' || results?.status === 'disqualified';
    const isForcedSubmitted = results?.status === 'forced_submitted';

    useEffect(() => {
        localStorage.removeItem('exam_attempt');
        if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => { /* ignore */ });
        }
        if (document.pictureInPictureElement) {
            document.exitPictureInPicture().catch(() => { /* ignore */ });
        }
    }, []);

    return (
        <PublicLayout>
            <div className="max-w-4xl w-full text-center space-y-10 px-4 py-8 md:py-12">
                <div className="space-y-6">
                    <div className="inline-flex items-center gap-3 px-4 py-2 bg-white border border-slate-200 rounded-full text-xs font-semibold text-slate-600 shadow-sm">
                        <img src="/LOGO HIMAKES.PNG" alt="Logo Himakes" className="w-6 h-6 object-contain" />
                        <span>Sistem Ujian Terintegrasi</span>
                    </div>

                    <h1 className="text-4xl md:text-5xl font-bold text-slate-800 tracking-tight leading-[1.1]">
                        {isCheated
                            ? <>Ujian <span className="text-red-700">Dihentikan!</span></>
                            : isForcedSubmitted
                                ? <>Ujian <span className="text-amber-700">Diselesaikan Otomatis!</span></>
                                : <>Ujian <span className="text-blue-700">Selesai!</span></>}
                    </h1>

                    <p className="text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
                        {isCheated
                            ? <>Sistem mendeteksi pelanggaran integritas sehingga sesi ujian dihentikan.</>
                            : isForcedSubmitted
                                ? <>Sistem menyelesaikan ujian Anda secara otomatis. Jawaban yang sudah sempat tersimpan tetap dihitung oleh sistem.</>
                                : <>Terima kasih telah menyelesaikan ujian ini. <br className="hidden md:block"/>Jawaban Anda telah berhasil kami terima dan disimpan ke dalam sistem.</>}
                    </p>
                </div>

                <Card className="max-w-sm mx-auto bg-white border border-slate-200 shadow-sm overflow-hidden">
                    <div className="p-6 sm:p-8 space-y-6">
                        {isCheated ? (
                            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-red-50 border border-red-100 rounded-2xl mx-auto flex items-center justify-center text-red-600">
                                <XCircle className="w-7 h-7 sm:w-8 sm:h-8" />
                            </div>
                        ) : (
                            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-green-50 border border-green-100 rounded-2xl mx-auto flex items-center justify-center text-green-600">
                                <CheckCircle2 className="w-7 h-7 sm:w-8 sm:h-8" />
                            </div>
                        )}

                        <div className="space-y-4 text-center">
                            <div className="bg-zinc-50 rounded-xl p-4 border border-zinc-100">
                                <p className="text-[10px] text-zinc-400 tracking-wider font-bold uppercase mb-1">Skor Akhir</p>
                                <p className="text-2xl font-black text-zinc-900">{results?.score || 0}</p>
                            </div>

                            <div className={cn(
                                "flex gap-3 sm:gap-4 items-start text-left p-4 border rounded-xl",
                                isCheated ? "bg-red-50 border-red-100" : "bg-blue-50/30 border-blue-100"
                            )}>
                                {isCheated ? (
                                    <ShieldAlert className="w-4 h-4 sm:w-5 sm:h-5 text-red-600 shrink-0 mt-0.5" />
                                ) : (
                                    <Mail className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 shrink-0 mt-0.5" />
                                )}
                                <div className="space-y-1">
                                    <p className={cn("text-xs sm:text-sm font-bold leading-tight", isCheated ? "text-red-800" : "text-slate-800")}>
                                        {isCheated ? "Status: Diskualifikasi" : isForcedSubmitted ? "Status: Selesai Otomatis" : "Informasi Hasil"}
                                    </p>
                                    <p className="text-[10px] sm:text-xs text-slate-500 leading-relaxed font-medium">
                                        {isCheated
                                            ? "Sistem mendeteksi pelanggaran integritas. Hasil ujian dibatalkan."
                                            : isForcedSubmitted
                                                ? "Biasanya ini terjadi karena waktu habis atau koneksi terlalu lama terputus. Hasil lengkap tetap akan diproses dan dikirim ke email Anda."
                                                : "Hasil lengkap akan dikirimkan otomatis ke email Anda dalam waktu maksimal 48 jam."}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="pt-2 sm:pt-4">
                            <NavActions
                                homeLabel="Kembali ke Dashboard"
                                homePath="/"
                                showBack={false}
                                className="w-full"
                            />
                        </div>
                    </div>
                </Card>

                <div className="pt-6 border-t border-slate-100 max-w-sm mx-auto">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Bantuan & Kendala</p>
                    <p className="text-[11px] text-slate-500 leading-relaxed font-medium">
                        Jika Anda mengalami kendala teknis, silakan gunakan tombol <strong>Bantuan</strong> di pojok kanan bawah layar.
                    </p>
                </div>

                <footer className="text-xs text-slate-400 font-medium">
                    &copy; 2026 Heco by Himakes.
                </footer>
            </div>
        </PublicLayout>
    );
};
export default ExamFinished;

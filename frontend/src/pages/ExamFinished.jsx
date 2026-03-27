import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Mail } from 'lucide-react';

import { Card } from '@/components/ui';
import NavActions from '@/components/NavActions';
import PublicLayout from '@/components/PublicLayout';

const ExamFinished = () => {
    useEffect(() => {
        localStorage.removeItem('exam_attempt');
        if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
        }
    }, []);

    return (
        <PublicLayout>
            <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5 }}
                className="w-full max-w-lg"
            >
                <Card className="text-center rounded-2xl p-8 border-green-100 shadow-lg shadow-zinc-700/10">
                    <div className="w-13 h-13 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                        <CheckCircle2 className="w-9 h-9 text-green-600" />
                    </div>

                    <h1 className="text-2xl font-semibold text-zinc-900 mb-2 text-center">Ujian Selesai!</h1>
                    <p className="text-zinc-500 mb-8 leading-relaxed text-center">
                        Terima kasih telah menyelesaikan ujian ini. Jawaban Anda telah berhasil kami terima dan disimpan ke dalam sistem.
                    </p>

                    <div className="bg-slate-50 rounded-xl p-6 border border-zinc-200 mb-3">
                        <p className="text-sm text-zinc-400 tracking-wider font-semibold mb-1 text-center">Status</p>
                        <p className="text-lg font-semibold text-zinc-900 text-center">Menunggu Penilaian Juri</p>
                    </div>

                    <div className="bg-white rounded-xl p-4 py-6 border border-zinc-200 shadow-sm mb-5 text-left relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50/50 rounded-full -mr-14 -mt-16 transition-transform group-hover:scale-110 duration-500" />
                        <div className="relative flex gap-4 items-start">
                            <div className="mt-0.5 shrink-0 w-9 h-9 bg-zinc-800 rounded-lg flex items-center justify-center">
                                <Mail className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <p className="text-md font-semibold text-zinc-800 mb-1">Informasi Hasil Ujian</p>
                                <p className="text-sm text-zinc-500 leading-relaxed font-medium">
                                    Hasil ujian lengkap akan dikirimkan secara otomatis ke alamat email Anda dalam waktu maksimal <strong className="text-blue-600">48 jam</strong>.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <NavActions
                            homeLabel="Kembali ke Beranda"
                            homePath="/"
                            showBack={false}
                        />

                        <div className="pt-6 border-t border-zinc-100">
                            <p className="text-xs font-semibold text-zinc-400 uppercase tracking-widest mb-2 text-center">Bantuan & Kendala</p>
                            <p className="text-sm text-zinc-500 max-w-sm mx-auto text-center font-medium">
                                Jika Anda mengalami kendala teknis, silakan gunakan tombol <strong>Bantuan</strong> di pojok kanan bawah layar.
                            </p>
                        </div>
                    </div>
                </Card>
            </motion.div>
        </PublicLayout>
    );
};

export default ExamFinished;

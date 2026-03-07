import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Mail } from 'lucide-react';

import { Card } from '@/components/ui';
import { useRedirectTimer } from '@/hooks/useRedirectTimer';
import NavActions from '@/components/NavActions';

const ExamFinished = () => {
    const seconds = useRedirectTimer(15, '/');

    useEffect(() => {
        localStorage.removeItem('exam_attempt');
        if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
        }
    }, []);

    return (
        <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-4">
            <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5 }}
            >
                <Card className="w-full max-w-lg text-center p-8 border-green-100 shadow-green-50/50">
                    <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <CheckCircle2 className="w-10 h-10 text-green-600" />
                    </div>

                    <h1 className="text-3xl font-bold text-zinc-900 mb-2 text-center">Ujian Selesai!</h1>
                    <p className="text-zinc-500 mb-8 leading-relaxed text-center">
                        Terika kasih telah menyelesaikan ujian ini. Jawaban Anda telah berhasil kami terima dan disimpan ke dalam sistem.
                    </p>

                    <div className="bg-zinc-50 rounded-xl p-6 border border-zinc-100 mb-6">
                        <p className="text-sm text-zinc-400 uppercase tracking-wider font-semibold mb-1 text-center">Status</p>
                        <p className="text-lg font-medium text-zinc-900 text-center">Menunggu Penilaian Juri</p>
                    </div>

                    <div className="bg-blue-50 rounded-xl p-4 border border-blue-100 mb-8 text-left flex gap-3 items-start">
                        <div className="mt-0.5 shrink-0"><Mail className="w-5 h-5 text-blue-600" /></div>
                        <div>
                            <p className="text-sm font-bold text-blue-800 mb-1">Informasi Hasil Ujian</p>
                            <p className="text-xs text-blue-700 leading-relaxed">
                                Hasil ujian lengkap akan dikirimkan ke alamat email yang Anda gunakan untuk masuk dalam waktu <strong>24 jam</strong> dari sekarang.
                            </p>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <NavActions 
                            homeLabel="Beranda" 
                            homePath="/" 
                            backLabel="Kembali"
                        />

                        <div className="pt-6 border-t border-zinc-100">
                            <p className="text-xs font-semibold text-zinc-400 uppercase tracking-widest mb-2 text-center">Bantuan & Kendala</p>
                            <p className="text-sm text-zinc-500 max-w-sm mx-auto text-center font-medium">
                                Jika Anda mengalami kendala teknis, silakan gunakan tombol <strong>Bantuan</strong> di pojok kanan bawah layar.
                            </p>
                        </div>

                        <p className="text-xs text-zinc-400 italic mt-2 text-center">
                            Otomatis kembali ke beranda dalam {seconds} detik...
                        </p>
                    </div>
                </Card>
            </motion.div>
        </div>
    );
};

export default ExamFinished;

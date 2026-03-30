import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Mail, Info, Clock, ExternalLink } from 'lucide-react';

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
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="w-full max-w-xl px-4"
            >
                <Card className="relative overflow-hidden p-0 rounded-[2rem] border-0 shadow-2xl shadow-zinc-200/50 bg-white">
                    {/* Decorative Background Elements */}
                    <div className="absolute top-0 right-0 w-64 h-64 bg-green-50/50 rounded-full -mr-32 -mt-32 blur-3xl pointer-events-none" />
                    <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-50/30 rounded-full -ml-32 -mb-32 blur-3xl pointer-events-none" />
                    
                    <div className="p-8 sm:p-12 relative z-10">
                        {/* Success Icon with Animation */}
                        <motion.div 
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ type: "spring", damping: 12, stiffness: 200, delay: 0.2 }}
                            className="w-20 h-20 bg-green-50 rounded-3xl flex items-center justify-center mx-auto mb-8 rotate-3"
                        >
                            <div className="w-14 h-14 bg-green-500 rounded-2xl flex items-center justify-center shadow-lg shadow-green-200 -rotate-3 transition-transform hover:rotate-0 duration-300">
                                <CheckCircle2 className="w-8 h-8 text-white" />
                            </div>
                        </motion.div>

                        <div className="text-center space-y-3 mb-10">
                            <h1 className="text-3xl sm:text-4xl font-extrabold text-zinc-900 tracking-tight">
                                Ujian Selesai!
                            </h1>
                            <p className="text-zinc-500 text-sm sm:text-base max-w-sm mx-auto leading-relaxed font-medium">
                                Terima kasih telah berpartisipasi. Jawaban Anda telah tersimpan dengan aman di sistem kami.
                            </p>
                        </div>

                        {/* Status Card */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                            <div className="bg-zinc-50 border border-zinc-100 p-5 rounded-2xl transition-all hover:bg-white hover:shadow-xl hover:shadow-zinc-200/50 group">
                                <div className="flex items-center gap-3 mb-3">
                                    <div className="p-2 bg-white rounded-lg border border-zinc-100 text-zinc-400 group-hover:text-blue-500 transition-colors">
                                        <Info size={16} />
                                    </div>
                                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Status Ujian</span>
                                </div>
                                <p className="text-base font-bold text-zinc-800">Menunggu Penilaian</p>
                            </div>
                            
                            <div className="bg-zinc-50 border border-zinc-100 p-5 rounded-2xl transition-all hover:bg-white hover:shadow-xl hover:shadow-zinc-200/50 group">
                                <div className="flex items-center gap-3 mb-3">
                                    <div className="p-2 bg-white rounded-lg border border-zinc-100 text-zinc-400 group-hover:text-amber-500 transition-colors">
                                        <Clock size={16} />
                                    </div>
                                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Estimasi Hasil</span>
                                    <span className="ml-auto text-[9px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full font-bold tracking-tight">Email</span>
                                </div>
                                <p className="text-base font-bold text-zinc-800">Maksimal 48 Jam</p>
                            </div>
                        </div>

                        {/* Info Message Box */}
                        <div className="relative group mb-10">
                            <div className="absolute inset-0 bg-blue-500/5 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity" />
                            <div className="relative p-6 bg-blue-50/50 border border-blue-100 rounded-2xl flex gap-5 items-start">
                                <div className="shrink-0 w-12 h-12 bg-white border border-blue-100 rounded-xl flex items-center justify-center shadow-sm">
                                    <Mail className="w-6 h-6 text-blue-500" />
                                </div>
                                <div className="space-y-1.5">
                                    <h4 className="text-sm font-bold text-blue-900">Konfirmasi Email Otomatis</h4>
                                    <p className="text-xs text-blue-800/70 leading-relaxed font-medium">
                                        Sertifikat dan detail hasil ujian akan dikirimkan ke email yang terdaftar. Pastikan folder <span className="text-blue-700 font-bold">Spam</span> juga diperiksa.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-8">
                            <NavActions
                                homeLabel="Kembali ke Beranda"
                                homePath="/"
                                showBack={false}
                                className="w-full flex justify-center"
                            />

                            <div className="pt-8 border-t border-zinc-100">
                                <div className="flex flex-col items-center gap-4">
                                    <div className="flex items-center gap-2 text-zinc-400">
                                        <div className="h-px w-8 bg-zinc-200" />
                                        <p className="text-[10px] font-bold uppercase tracking-[0.2em]">Pusat Bantuan</p>
                                        <div className="h-px w-8 bg-zinc-200" />
                                    </div>
                                    <p className="text-xs text-zinc-500 max-w-xs mx-auto text-center leading-relaxed font-medium">
                                        Mengalami kendala teknis atau tidak menerima email? Silakan hubungi panitia melalui tombol bantuan.
                                    </p>
                                    <button className="flex items-center gap-2 text-xs font-bold text-zinc-900 hover:text-blue-600 transition-colors cursor-help group">
                                        Butuh Bantuan Lebih Lanjut?
                                        <ExternalLink size={12} className="text-zinc-300 group-hover:text-blue-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </Card>
                
                {/* Bottom Decorative Footer */}
                <p className="mt-8 text-center text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                    &copy; 2026 HECO HIMAKES • Cerdas Cermat Online
                </p>
            </motion.div>
        </PublicLayout>
    );
};

export default ExamFinished;

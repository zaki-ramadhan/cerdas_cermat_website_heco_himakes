import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldAlert, AlertTriangle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui';
import { cn } from '@/utils/utils';

const ViolationModal = ({ 
    isOpen, 
    violationCount,
    message,
    onAcknowledge,
    isDisqualified = false,
    redirectTimer = 0,
    absentSeconds = 0 // New prop
}) => {
    if (!isOpen) return null;

    const isCritical = violationCount >= 2 || isDisqualified;
    // Calculate remaining time before DQ (assuming 15s limit from hook)
    const remainingTime = Math.max(0, 15 - absentSeconds);
    const showTimer = absentSeconds > 0 && !isDisqualified;
    
    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
            >
                <motion.div
                    initial={{ scale: 0.95, opacity: 0, y: 10 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.95, opacity: 0, y: 10 }}
                    className="bg-white w-full max-w-[420px] rounded-xl shadow-2xl overflow-hidden border border-red-100 ring-4 ring-red-50"
                >
                    <div className="p-6 space-y-5">
                        <div className="flex items-start gap-4">
                            <div className={cn(
                                "p-3 rounded-full shrink-0 flex items-center justify-center animate-pulse",
                                isCritical || showTimer ? "bg-red-100 text-red-600" : "bg-amber-100 text-amber-600"
                            )}>
                                {isCritical || showTimer ? <ShieldAlert size={28} /> : <AlertTriangle size={28} />}
                            </div>
                            <div className="space-y-1.5 flex-1">
                                <h2 className="text-xl font-bold text-slate-900 tracking-tight leading-none">
                                    {isDisqualified ? 'Diskualifikasi!' : showTimer ? 'Peringatan Absensi!' : isCritical ? 'Peringatan Keras' : 'Peringatan Sistem'}
                                </h2>
                                <p className="text-[15px] text-slate-600 leading-relaxed font-medium">
                                    {showTimer ? `Anda terdeteksi meninggalkan ujian. Kembali dalam ${remainingTime} detik atau Anda akan didiskualifikasi!` : message}
                                </p>
                            </div>
                        </div>

                        {/* MODE NORMAL: Tampilkan Progress Pelanggaran */}
                        {!isDisqualified && !showTimer && (
                            <div className="pt-2 space-y-3">
                                <div className="flex justify-between items-center text-xs font-bold uppercase tracking-wider text-slate-400">
                                    <span>Tingkat Pelanggaran</span>
                                    <span className={cn("text-base", violationCount >= 2 ? "text-red-600" : "text-slate-700")}>
                                        {violationCount} <span className="text-slate-400 text-xs">/ 3</span>
                                    </span>
                                </div>
                                {/* Progress Bar Pelanggaran */}
                                <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-100">
                                    <div className="flex h-full w-full">
                                        {[1, 2, 3].map((step) => (
                                            <div key={step} className="flex-1 border-r border-white last:border-0 relative bg-slate-100">
                                                {violationCount >= step && (
                                                    <motion.div 
                                                        initial={{ scaleX: 0 }}
                                                        animate={{ scaleX: 1 }}
                                                        className={cn(
                                                            "absolute inset-0 origin-left",
                                                            violationCount >= 2 ? "bg-red-500" : "bg-amber-400"
                                                        )}
                                                    />
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <p className="text-[10px] text-slate-400 text-center italic">
                                    Mencapai 3 pelanggaran akan mendiskualifikasi Anda.
                                </p>
                            </div>
                        )}

                        {/* MODE TIMER: Tampilkan Countdown Merah */}
                        {showTimer && (
                            <div className="space-y-3 pt-2">
                                <div className="flex justify-between items-end">
                                    <span className="text-xs font-bold text-red-600 uppercase tracking-wider animate-pulse">Waktu Tersisa</span>
                                    <span className="text-2xl font-black text-red-600 font-mono leading-none">{remainingTime}s</span>
                                </div>
                                <div className="w-full bg-red-50 rounded-full h-4 overflow-hidden border border-red-100">
                                    <motion.div 
                                        initial={{ width: "100%" }}
                                        animate={{ width: `${(remainingTime / 15) * 100}%` }}
                                        transition={{ duration: 0.5, ease: "linear" }}
                                        className="h-full bg-red-600 shadow-[0_0_10px_rgba(220,38,38,0.5)]" 
                                    />
                                </div>
                                <p className="text-[11px] text-red-500 text-center font-medium">
                                    Sistem akan menutup ujian jika Anda tidak segera kembali.
                                </p>
                            </div>
                        )}

                        <div className="pt-2 flex items-center justify-end gap-4 border-t border-slate-50 mt-2">
                            {isDisqualified && redirectTimer > 0 && (
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">
                                    Keluar otomatis {redirectTimer}s
                                </span>
                            )}
                            <Button 
                                onClick={onAcknowledge}
                                className={cn(
                                    "px-8 h-11 text-sm font-bold rounded-lg transition-all shadow-md active:scale-[0.98] w-full sm:w-auto",
                                    "bg-red-600 hover:bg-red-700 text-white border-red-600"
                                )}
                            >
                                {isDisqualified ? 'Keluar Sekarang' : showTimer ? 'SAYA KEMBALI (LANJUT UJIAN)' : 'SAYA MENGERTI'}
                            </Button>
                        </div>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
};

export default ViolationModal;

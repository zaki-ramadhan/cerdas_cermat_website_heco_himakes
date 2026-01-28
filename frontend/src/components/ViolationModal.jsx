import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldAlert, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui';
import { cn } from '@/utils/utils';

const ViolationModal = ({
    isOpen,
    violationCount,
    message,
    onAcknowledge,
    isDisqualified = false,
    redirectTimer = 0,
    absentSeconds = 0
}) => {
    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4"
                    // Disable click outside to close
                >
                    <motion.div
                        initial={{ scale: 0.95, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.95, opacity: 0 }}
                        onClick={(e) => e.stopPropagation()} // Prevent clicks inside modal from propagating
                        className="bg-white w-full max-w-[400px] rounded-xl shadow-2xl border border-slate-200 p-6"
                    >
                        <div className="flex flex-col gap-4">
                            {/* Header & Icon */}
                            <div className="flex items-start gap-4">
                                <div className={cn(
                                    "p-3 rounded-full shrink-0",
                                    (violationCount >= 2 || isDisqualified || absentSeconds > 2) ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-600"
                                )}>
                                    {(violationCount >= 2 || isDisqualified || absentSeconds > 2) ? <ShieldAlert size={24} /> : <AlertTriangle size={24} />}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h2 className="text-lg font-bold text-slate-900 break-words">
                                        {isDisqualified ? 'Diskualifikasi Peserta' : (absentSeconds > 2) ? 'Peringatan Absensi' : 'Peringatan Sistem'}
                                    </h2>
                                    <p className="text-sm text-slate-500 mt-1 leading-relaxed break-words">
                                        {(absentSeconds > 2 && !isDisqualified)
                                            ? "Sistem mendeteksi Anda meninggalkan halaman ujian. Mohon segera kembali."
                                            : message}
                                    </p>
                                </div>
                            </div>

                            {/* Content Body */}
                            <div className="pl-[52px] space-y-4">

                                {/* TIMER MODE */}
                                {(absentSeconds > 2 && !isDisqualified) && (
                                    <div className="bg-red-50 rounded-lg p-3 border border-red-100 flex items-center justify-between">
                                        <span className="text-xs font-bold text-red-700 uppercase tracking-wider">Waktu Tersisa</span>
                                        <span className="text-xl font-bold text-red-600 font-mono">{Math.max(0, 12 - absentSeconds)}s</span>
                                    </div>
                                )}

                                {/* NORMAL MODE: Violation Dots */}
                                {!isDisqualified && absentSeconds <= 2 && (
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between text-xs text-slate-500 font-bold uppercase tracking-wide">
                                            <span>Pelanggaran</span>
                                            <span>{violationCount} / 3</span>
                                        </div>
                                        <div className="flex gap-2">
                                            {[1, 2, 3].map((step) => (
                                                <div
                                                    key={step}
                                                    className={cn(
                                                        "h-1.5 flex-1 rounded-full transition-colors duration-300",
                                                        violationCount >= step
                                                            ? (violationCount >= 2 ? "bg-red-500" : "bg-amber-400")
                                                            : "bg-slate-100"
                                                    )}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Actions */}
                                <div className="flex items-center justify-end gap-3 pt-2">
                                    {isDisqualified && redirectTimer > 0 && (
                                        <span className="text-[11px] font-bold text-slate-400 uppercase">
                                            Keluar {redirectTimer}s
                                        </span>
                                    )}
                                    <Button
                                        onClick={onAcknowledge}
                                        variant={(violationCount >= 2 || isDisqualified || absentSeconds > 2) ? "destructive" : "default"}
                                        className={cn(
                                            "min-w-[120px] font-semibold shadow-sm h-10 text-xs",
                                            !(violationCount >= 2 || isDisqualified || absentSeconds > 2) && "bg-slate-900 hover:bg-slate-800 text-white"
                                        )}
                                    >
                                        {isDisqualified ? 'Keluar Sekarang' : (absentSeconds > 2) ? 'Saya Kembali' : 'Saya Mengerti'}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default ViolationModal;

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
    redirectTimer = 0
}) => {
    if (!isOpen) return null;

    const isCritical = violationCount >= 3 || isDisqualified;
    
    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px] z-[100] flex items-center justify-center p-4"
            >
                <motion.div
                    initial={{ scale: 0.98, opacity: 0, y: 10 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.98, opacity: 0, y: 10 }}
                    className="bg-white w-full max-w-[400px] rounded-xl shadow-xl overflow-hidden border border-slate-200"
                >
                    <div className="p-6 space-y-4">
                        <div className="flex items-start gap-4">
                            <div className={cn(
                                "p-2 rounded-lg shrink-0",
                                isCritical ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-600"
                            )}>
                                {isCritical ? <ShieldAlert size={20} /> : <AlertTriangle size={20} />}
                            </div>
                            <div className="space-y-1">
                                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                                    {isDisqualified ? 'Diskualifikasi Peserta' : isCritical ? 'Peringatan Keras' : 'Peringatan Sistem'}
                                </h2>
                                <p className="text-[15px] text-slate-500 leading-relaxed">
                                    {message}
                                </p>
                            </div>
                        </div>

                        {!isDisqualified && (
                            <div className="pt-2 space-y-3">
                                <div className="flex justify-between items-center text-xs font-bold uppercase tracking-wider text-slate-400">
                                    <span>Status Pelanggaran</span>
                                    <span className={cn(violationCount >= 4 ? "text-red-600" : "text-slate-600")}>
                                        {violationCount} / 5
                                    </span>
                                </div>
                                <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                    <motion.div 
                                        initial={{ width: 0 }}
                                        animate={{ width: `${(violationCount / 5) * 100}%` }}
                                        className={cn(
                                            "h-full transition-all duration-500",
                                            violationCount >= 4 ? "bg-red-500" : "bg-amber-500"
                                        )} 
                                    />
                                </div>
                            </div>
                        )}

                        <div className="pt-2 flex items-center justify-end gap-4">
                            {isDisqualified && redirectTimer > 0 && (
                                <span className="text-[13px] italic text-slate-400 font-medium">
                                    Otomatis keluar dalam {redirectTimer}s...
                                </span>
                            )}
                            <Button 
                                onClick={onAcknowledge}
                                className={cn(
                                    "px-6 h-10 text-sm font-semibold rounded-md transition-all active:scale-[0.97]",
                                    isCritical 
                                        ? "bg-slate-900 hover:bg-slate-800 text-white" 
                                        : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                                )}
                            >
                                {isDisqualified ? 'Keluar Sekarang' : 'Saya Mengerti'}
                            </Button>
                        </div>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
};

export default ViolationModal;

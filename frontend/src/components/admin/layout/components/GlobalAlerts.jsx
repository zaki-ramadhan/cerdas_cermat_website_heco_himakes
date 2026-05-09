import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Info, Loader2, CheckCheck } from "lucide-react";

const GlobalAlerts = ({
    showInfoAlert, setShowInfoAlert, infoMessage,
    hasActiveTask, isTaskAlertVisible, setIsTaskAlertVisible, activeJobsCount,
    showSuccessAlert, setShowSuccessAlert
}) => {
    const pendingQueueLabel = activeJobsCount === 1
        ? "1 proses email masih menunggu di antrean."
        : `${activeJobsCount} proses email masih menunggu di antrean.`;

    return (
        <div className="fixed bottom-4 inset-x-0 md:inset-x-auto md:right-4 z-[60] flex flex-col items-center md:items-end gap-3 select-none pointer-events-none px-4">
            <AnimatePresence mode="popLayout">
                {showInfoAlert && (
                    <motion.div
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 20, opacity: 0 }}
                        className="pointer-events-auto w-full max-w-sm"
                    >
                        <div className="bg-zinc-900 text-white border border-zinc-800 shadow-2xl rounded-2xl p-5 flex items-start gap-4 overflow-hidden relative group">
                            <button
                                onClick={() => setShowInfoAlert(false)}
                                className="absolute top-2 right-2 p-1 text-zinc-500 hover:text-white rounded-full transition-all cursor-pointer"
                            >
                                <X size={14} />
                            </button>
                            <div className="h-10 w-10 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 border border-zinc-700 shrink-0">
                                <Info size={20} />
                            </div>
                            <div className="flex-1 pr-2 text-left">
                                <p className="text-[13px] font-bold text-white tracking-tight leading-none">Informasi Proses</p>
                                <p className="text-[11px] text-zinc-400 font-medium mt-2 leading-relaxed">{infoMessage}</p>
                            </div>
                        </div>
                    </motion.div>
                )}

                {hasActiveTask && isTaskAlertVisible && (
                    <motion.div
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 20, opacity: 0 }}
                        className="pointer-events-auto w-full max-w-xs mx-auto md:mr-0"
                    >
                        <div className="bg-white/95 backdrop-blur-md border border-zinc-200 shadow-2xl rounded-2xl p-5 flex items-center gap-4 overflow-hidden relative group">
                            <button
                                onClick={() => setIsTaskAlertVisible(false)}
                                className="absolute top-2 right-2 p-1 text-zinc-400 hover:text-zinc-900 rounded-full opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                            >
                                <X size={14} />
                            </button>
                            <div className="h-10 w-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 border border-blue-100 shrink-0">
                                <Loader2 size={20} className="animate-spin" />
                            </div>
                            <div className="flex-1 text-left">
                                <p className="text-[13px] font-bold text-zinc-900 tracking-tight leading-none">Antrean Email Sedang Diproses</p>
                                <p className="text-[11px] text-zinc-500 font-medium mt-2 leading-relaxed">{pendingQueueLabel}</p>
                            </div>
                        </div>
                    </motion.div>
                )}

                {showSuccessAlert && (
                    <motion.div
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 20, opacity: 0 }}
                        className="pointer-events-auto w-full max-w-xs mx-auto md:mr-0"
                    >
                        <div className="bg-white/95 backdrop-blur-md border border-emerald-100 shadow-2xl rounded-2xl p-5 flex items-center gap-4 overflow-hidden relative group">
                            <button
                                onClick={() => setShowSuccessAlert(false)}
                                className="absolute top-2 right-2 p-1 text-zinc-400 hover:text-zinc-900 rounded-full opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                            >
                                <X size={14} />
                            </button>
                            <div className="h-10 w-10 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600 border border-emerald-100 shrink-0">
                                <CheckCheck size={20} />
                            </div>
                            <div className="flex-1 text-left">
                                <p className="text-[13px] font-bold text-emerald-900 tracking-tight leading-none">Pengiriman Selesai</p>
                                <p className="text-[11px] text-emerald-600/80 font-medium mt-2 leading-relaxed">Seluruh laporan telah berhasil dikirim.</p>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default GlobalAlerts;

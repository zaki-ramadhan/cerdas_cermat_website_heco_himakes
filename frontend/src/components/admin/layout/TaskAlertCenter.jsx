import React, { useEffect, useRef, useState } from "react";
import { Loader2, CheckCheck, X, Info } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAdminQueueStatusQuery } from "@/hooks/useAdminQueueStatusQuery";

const TaskAlertCenter = ({ showInfoAlert, setShowInfoAlert, infoMessage }) => {
    const [isVisible, setIsVisible] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const isInitialized = React.useRef(false);
    const stateRef = useRef({ hasActiveTask: false, activeJobsCount: 0 });
    const queueStatus = useAdminQueueStatusQuery({ enabled: !!localStorage.getItem("token") });
    const hasActiveTask = queueStatus.hasActiveTask;
    const activeJobsCount = queueStatus.activeJobsCount;
    const pendingQueueLabel = activeJobsCount === 1
        ? "1 proses email masih menunggu di antrean."
        : `${activeJobsCount} proses email masih menunggu di antrean.`;

    useEffect(() => {
        const isActive = hasActiveTask;
        const count = activeJobsCount;

        if (!isInitialized.current) {
            stateRef.current = { hasActiveTask: isActive, activeJobsCount: count };
            isInitialized.current = true;
            return;
        }

        const { hasActiveTask: prevIsActive, activeJobsCount: prevCount } = stateRef.current;

        if (prevIsActive && !isActive) {
            const stateTimeoutId = window.setTimeout(() => {
                setShowSuccess(true);
                setIsVisible(false);
            }, 0);
            const timeoutId = window.setTimeout(() => setShowSuccess(false), 5000);
            stateRef.current = { hasActiveTask: isActive, activeJobsCount: count };
            return () => {
                window.clearTimeout(stateTimeoutId);
                window.clearTimeout(timeoutId);
            };
        }

        if (count > prevCount) {
            const stateTimeoutId = window.setTimeout(() => {
                setIsVisible(true);
                setShowSuccess(false);
            }, 0);
            stateRef.current = { hasActiveTask: isActive, activeJobsCount: count };
            return () => window.clearTimeout(stateTimeoutId);
        }

        stateRef.current = { hasActiveTask: isActive, activeJobsCount: count };
        return undefined;
    }, [activeJobsCount, hasActiveTask]);

    return (
        <div className="fixed bottom-4 inset-x-0 md:inset-x-auto md:right-4 z-60 flex flex-col items-center md:items-end gap-2.5 select-none pointer-events-none px-4">
            <AnimatePresence mode="popLayout">
                {showInfoAlert && (
                    <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} className="pointer-events-auto w-full max-w-sm">
                        <div className="bg-zinc-900 text-white border border-zinc-800 shadow-2xl rounded-xl p-3.5 flex items-start gap-3.5 relative pr-8">
                            <button onClick={() => setShowInfoAlert(false)} className="absolute top-2 right-2 p-1 text-zinc-500 hover:text-white transition-all cursor-pointer"><X size={14} /></button>
                            <div className="h-9 w-9 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 border border-zinc-700 shrink-0"><Info size={18} /></div>
                            <div className="flex-1 text-left">
                                <p className="text-[13px] font-bold text-white tracking-tight">Informasi Proses</p>
                                <p className="text-[11px] text-zinc-400 font-medium mt-0.5 leading-relaxed">{infoMessage}</p>
                            </div>
                        </div>
                    </motion.div>
                )}
                {hasActiveTask && isVisible && (
                    <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} className="pointer-events-auto w-full max-w-xs mx-auto md:mr-0">
                        <div className="bg-white/95 backdrop-blur-md border border-zinc-200 shadow-2xl rounded-xl p-3.5 flex items-center gap-3.5 relative group pr-8">
                            <button onClick={() => setIsVisible(false)} className="absolute top-2 right-2 p-1 text-zinc-400 hover:text-zinc-900 rounded-full opacity-0 group-hover:opacity-100 transition-all cursor-pointer"><X size={14} /></button>
                            <div className="h-9 w-9 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 border border-blue-100 shrink-0"><Loader2 size={18} className="animate-spin" /></div>
                            <div className="flex-1 text-left">
                                <p className="text-[13px] font-bold text-zinc-900 tracking-tight">Antrean Email Sedang Diproses</p>
                                <p className="text-[11px] text-zinc-500 font-medium mt-0.5 leading-relaxed">{pendingQueueLabel}</p>
                            </div>
                        </div>
                    </motion.div>
                )}
                {showSuccess && (
                    <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} className="pointer-events-auto w-full max-w-xs mx-auto md:mr-0">
                        <div className="bg-white/95 backdrop-blur-md border border-emerald-100 shadow-2xl rounded-xl p-3.5 flex items-center gap-3.5 relative pr-8">
                            <button onClick={() => setShowSuccess(false)} className="absolute top-2 right-2 p-1 text-zinc-400 hover:text-zinc-900 rounded-full transition-all cursor-pointer"><X size={14} /></button>
                            <div className="h-9 w-9 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600 border border-emerald-100 shrink-0"><CheckCheck size={18} /></div>
                            <div className="flex-1 text-left">
                                <p className="text-[13px] font-bold text-emerald-900 tracking-tight">Pengiriman Selesai</p>
                                <p className="text-[11px] text-emerald-600/80 font-medium mt-0.5 leading-relaxed">Berhasil dikirim.</p>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default TaskAlertCenter;

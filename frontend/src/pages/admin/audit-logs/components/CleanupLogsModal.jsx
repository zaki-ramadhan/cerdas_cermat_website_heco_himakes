import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, X, Trash2, Calendar, ShieldAlert, ChevronDown, Copy } from "lucide-react";
import { Button, Input, Label } from "@/components/ui";
import { cn } from "@/utils/utils";
import api from "@/api/axios";
import { toast } from "react-toastify";

const CleanupLogsModal = ({ isOpen, onClose, onCleanupSuccess }) => {
    const [retention, setRetention] = useState("30");
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [confirmText, setConfirmText] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);

    const options = [
        { v: "30", l: "Lebih tua dari 30 hari", icon: <Calendar size={14} /> },
        { v: "90", l: "Lebih tua dari 90 hari", icon: <Calendar size={14} /> },
        { v: "180", l: "Lebih tua dari 180 hari", icon: <Calendar size={14} /> },
        { v: "0", l: "Hapus Semua Data", icon: <AlertTriangle size={14} className="text-red-500" /> },
    ];

    const selectedOption = options.find(o => o.v === retention);
    const requiredPhrase = "Saya Yakin Hapus Semua Log";

    const handleCopy = () => {
        navigator.clipboard.writeText(requiredPhrase);
        toast.info("Kalimat konfirmasi berhasil disalin.");
    };

    const handleCleanup = async () => {
        if (retention === "0" && confirmText !== requiredPhrase) {
            toast.error(`Silakan ketik '${requiredPhrase}' untuk mengonfirmasi.`);
            return;
        }

        setIsDeleting(true);
        try {
            const res = await api.delete("/admin/audit-logs/cleanup", {
                data: { older_than_days: parseInt(retention) }
            });
            toast.success(res.data.message);
            onCleanupSuccess();
            onClose();
        } catch (err) {
            toast.error(err.response?.data?.message || "Gagal membersihkan log");
        } finally {
            setIsDeleting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6">
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="absolute inset-0 bg-zinc-950/60 backdrop-blur-sm"
                />
                
                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-zinc-200"
                >
                    <div className="p-6">
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-zinc-100 rounded-lg">
                                    <ShieldAlert className="w-5 h-5 text-zinc-900" />
                                </div>
                                <h3 className="text-lg font-bold text-zinc-900 tracking-tight">Pembersihan Audit Log</h3>
                            </div>
                            <button onClick={onClose} className="p-2 hover:bg-zinc-100 rounded-full transition-colors cursor-pointer">
                                <X size={20} className="text-zinc-400" />
                            </button>
                        </div>

                        <div className="space-y-6">
                            <div className="p-4 bg-amber-50/50 border border-amber-100 rounded-xl flex gap-3">
                                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                                <div className="space-y-1">
                                    <p className="text-xs text-amber-900 font-bold">Peringatan Keamanan</p>
                                    <p className="text-[11px] leading-relaxed text-amber-800/80 font-medium">
                                        Data yang dihapus tidak dapat dikembalikan. Log sangat penting untuk audit kepatuhan dan investigasi masalah.
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <Label className="text-zinc-600 font-semibold">Pilih Rentang Waktu</Label>
                                    
                                    <div className="relative">
                                        <button
                                            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                            className={cn(
                                                "w-full h-11 px-4 flex items-center justify-between bg-zinc-50 border rounded-xl text-xs transition-all cursor-pointer",
                                                isDropdownOpen ? "border-blue-400 ring-4 ring-blue-500/5 bg-white" : "border-zinc-200 hover:border-zinc-300"
                                            )}
                                        >
                                            <div className="flex items-center gap-3 font-medium text-zinc-700">
                                                {selectedOption.icon}
                                                {selectedOption.l}
                                            </div>
                                            <ChevronDown size={14} className={cn("text-zinc-400 transition-transform", isDropdownOpen && "rotate-180 text-blue-500")} />
                                        </button>

                                        <AnimatePresence>
                                            {isDropdownOpen && (
                                                <>
                                                    <div className="fixed inset-0 z-[100]" onClick={() => setIsDropdownOpen(false)} />
                                                    <motion.div
                                                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                                        className="absolute top-full left-0 right-0 mt-2 p-1.5 bg-white border border-zinc-200 rounded-xl shadow-xl z-[101] overflow-hidden"
                                                    >
                                                        {options.map((opt) => (
                                                            <button
                                                                key={opt.v}
                                                                onClick={() => {
                                                                    setRetention(opt.v);
                                                                    setIsDropdownOpen(false);
                                                                    setConfirmText("");
                                                                }}
                                                                className={cn(
                                                                    "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer",
                                                                    retention === opt.v ? "bg-blue-50 text-blue-600 shadow-sm" : "text-zinc-600 hover:bg-zinc-50"
                                                                )}
                                                            >
                                                                {opt.icon}
                                                                {opt.l}
                                                            </button>
                                                        ))}
                                                    </motion.div>
                                                </>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                </div>

                                {retention === "0" && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: "auto" }}
                                        className="space-y-3 pt-2"
                                    >
                                        <div className="p-4 bg-red-50/50 rounded-xl border border-red-100/50">
                                            <p className="text-[10px] text-red-500 font-bold uppercase tracking-wider mb-2">Konfirmasi Diperlukan</p>
                                            <p className="text-[11px] text-red-800/80 font-medium leading-relaxed mb-3">
                                                Ketik atau salin kalimat di bawah ini:
                                            </p>
                                            <div 
                                                onClick={handleCopy}
                                                className="group flex items-center justify-between bg-white border border-red-200 rounded-lg px-3 py-2.5 cursor-copy active:bg-red-50 transition-colors shadow-sm"
                                            >
                                                <span className="font-mono text-xs text-red-600 font-bold tracking-tight">{requiredPhrase}</span>
                                                <Copy size={14} className="text-red-300 group-hover:text-red-500 transition-colors" />
                                            </div>
                                        </div>
                                        <Input
                                            value={confirmText}
                                            onChange={(e) => setConfirmText(e.target.value)}
                                            placeholder="Tulis kalimat konfirmasi..."
                                            className="h-11 border-red-200 focus:border-red-400 focus:ring-red-500/5 placeholder:text-red-200 text-red-600 text-xs font-medium"
                                        />
                                    </motion.div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="p-6 bg-zinc-50 border-t border-zinc-100 flex items-center justify-end gap-3 rounded-b-2xl">
                        <Button variant="secondary" size="sm" onClick={onClose} disabled={isDeleting}>
                            Batal
                        </Button>
                        <Button
                            variant={retention === "0" ? "danger" : "primary"}
                            size="sm"
                            onClick={handleCleanup}
                            disabled={isDeleting || (retention === "0" && confirmText !== requiredPhrase)}
                            className="gap-2 px-6 min-w-[120px]"
                        >
                            {isDeleting ? (
                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                <Trash2 size={14} />
                            )}
                            {retention === "0" ? "Hapus Permanen" : "Bersihkan Log"}
                        </Button>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

export default CleanupLogsModal;

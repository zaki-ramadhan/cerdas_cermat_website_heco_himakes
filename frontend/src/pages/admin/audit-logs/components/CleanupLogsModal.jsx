import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, X, Trash2, Calendar, ShieldAlert } from "lucide-react";
import { Button, Input, Label } from "@/components/ui";
import { cn } from "@/utils/utils";
import api from "@/api/axios";
import { toast } from "react-toastify";

const CleanupLogsModal = ({ isOpen, onClose, onCleanupSuccess }) => {
    const [retention, setRetention] = useState("30");
    const [confirmText, setConfirmText] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);

    const handleCleanup = async () => {
        if (retention === "0" && confirmText !== "HAPUS") {
            toast.error("Silakan ketik 'HAPUS' untuk mengonfirmasi.");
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
                    className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-zinc-200"
                >
                    <div className="p-6">
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-amber-50 rounded-lg">
                                    <ShieldAlert className="w-5 h-5 text-amber-600" />
                                </div>
                                <h3 className="text-lg font-bold text-zinc-900 tracking-tight">Pembersihan Audit Log</h3>
                            </div>
                            <button onClick={onClose} className="p-2 hover:bg-zinc-100 rounded-full transition-colors">
                                <X size={20} className="text-zinc-400" />
                            </button>
                        </div>

                        <div className="space-y-6">
                            <div className="p-4 bg-amber-50/50 border border-amber-100 rounded-xl flex gap-3">
                                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                                <p className="text-xs leading-relaxed text-amber-800 font-medium">
                                    Tindakan ini akan menghapus rekaman aktivitas secara permanen. Pastikan Anda telah mengarsipkan data jika diperlukan.
                                </p>
                            </div>

                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <Label className="text-zinc-600 font-semibold">Rentang Waktu Retensi</Label>
                                    <div className="relative">
                                        <select
                                            value={retention}
                                            onChange={(e) => setRetention(e.target.value)}
                                            className="w-full h-11 pl-11 pr-4 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:ring-4 focus:ring-blue-500/5 focus:border-blue-400 outline-none transition-all appearance-none cursor-pointer"
                                        >
                                            <option value="30">Lebih tua dari 30 hari</option>
                                            <option value="90">Lebih tua dari 90 hari</option>
                                            <option value="180">Lebih tua dari 180 hari</option>
                                            <option value="0">Hapus Semua Data (Sangat Berbahaya)</option>
                                        </select>
                                        <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                                    </div>
                                </div>

                                {retention === "0" && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: "auto" }}
                                        className="space-y-2"
                                    >
                                        <Label className="text-red-600 font-bold">Konfirmasi Penghapusan Total</Label>
                                        <Input
                                            value={confirmText}
                                            onChange={(e) => setConfirmText(e.target.value.toUpperCase())}
                                            placeholder="Ketik 'HAPUS' untuk konfirmasi"
                                            className="h-11 border-red-200 focus:border-red-400 focus:ring-red-500/5 placeholder:text-red-200 text-red-600 font-bold"
                                        />
                                    </motion.div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="p-6 bg-zinc-50 border-t border-zinc-100 flex items-center justify-end gap-3">
                        <Button variant="secondary" onClick={onClose} disabled={isDeleting}>
                            Batal
                        </Button>
                        <Button
                            variant="danger"
                            onClick={handleCleanup}
                            disabled={isDeleting || (retention === "0" && confirmText !== "HAPUS")}
                            className="gap-2 px-6"
                        >
                            {isDeleting ? (
                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                <Trash2 size={16} />
                            )}
                            {retention === "0" ? "Bersihkan Semua" : "Bersihkan Data Lama"}
                        </Button>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

export default CleanupLogsModal;

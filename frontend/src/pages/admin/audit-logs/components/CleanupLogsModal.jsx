import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, X, Trash2, Calendar, ShieldAlert, ChevronDown, Copy } from "lucide-react";
import { Button, Input, Label } from "@/components/ui";
import { cn, copyToClipboard } from "@/utils/utils";
import api from "@/api/axios";
import { toast } from "react-toastify";

import ActionImpactNotice from "@/components/admin/ActionImpactNotice";
import { useEscapeToClose } from "@/hooks/useEscapeToClose";

const CleanupLogsModal = ({ isOpen, onClose, onCleanupSuccess }) => {
    const [retention, setRetention] = useState("7");
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [confirmText, setConfirmText] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);

    const options = [
        { v: "1", l: "24 Jam Terakhir (1 Hari)", icon: <Calendar size={14} /> },
        { v: "3", l: "3 Hari Terakhir", icon: <Calendar size={14} /> },
        { v: "7", l: "7 Hari Terakhir (1 Minggu)", icon: <Calendar size={14} /> },
        { v: "30", l: "30 Hari Terakhir (1 Bulan)", icon: <Calendar size={14} /> },
        { v: "90", l: "90 Hari Terakhir (3 Bulan)", icon: <Calendar size={14} /> },
        { v: "0", l: "Hapus Semua Data", icon: <AlertTriangle size={14} className="text-red-500" /> },
    ];

    const selectedOption = options.find(o => o.v === retention) || options[2];
    const requiredPhrase = "Saya Yakin Hapus Semua Log";

    useEscapeToClose(isOpen, onClose, { disabled: isDeleting });

    const handleCopy = () => {
        copyToClipboard(requiredPhrase, "Kalimat konfirmasi");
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
                    className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-zinc-200 flex flex-col"
                >
                    <div className="p-4 sm:p-6 pb-2 sm:pb-3 border-b border-zinc-50 flex items-center justify-between shrink-0">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-zinc-100 rounded-lg shrink-0">
                                <ShieldAlert className="w-5 h-5 text-zinc-900" />
                            </div>
                            <h3 className="text-base sm:text-lg font-bold text-zinc-900 tracking-tight leading-tight">Pembersihan Audit Log</h3>
                        </div>
                        <button onClick={onClose} className="p-2 hover:bg-zinc-100 rounded-full transition-colors cursor-pointer shrink-0">
                            <X size={20} className="text-zinc-400" />
                        </button>
                    </div>

                    <div className="p-4 sm:p-6 space-y-5">
                        <div className="space-y-4">
                            <div className="space-y-3">
                                <p className="text-zinc-600 text-[11px] sm:text-xs md:text-sm leading-relaxed">
                                    Anda akan menghapus log aktivitas sistem sesuai rentang waktu yang dipilih. Log yang dihapus tidak dapat dikembalikan.
                                </p>
                                <ActionImpactNotice
                                    title="Dampak Penghapusan"
                                    items={[
                                        { label: "Data", desc: "Data audit log terpilih akan dimusnahkan secara permanen." },
                                        { label: "Audit", desc: "Riwayat jejak aktivitas pengguna tidak akan tersedia lagi." },
                                        { label: "Kepatuhan", desc: "Gunakan fitur ini hanya jika data log sudah terlalu besar." }
                                    ]}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label className="text-zinc-700 font-bold text-xs">Pilih Rentang Waktu</Label>
                                <p className="text-[11px] text-zinc-500 leading-relaxed">
                                    Opsi di bawah akan menghapus log yang tercatat dalam rentang waktu terakhir sesuai pilihan Anda.
                                </p>

                                <div className="relative">
                                    <button
                                        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                        className={cn(
                                            "w-full h-11 px-4 flex items-center justify-between bg-zinc-50 border rounded-xl text-xs transition-all cursor-pointer",
                                            isDropdownOpen ? "border-red-400 ring-4 ring-red-500/5 bg-white" : "border-zinc-200 hover:border-zinc-300"
                                        )}
                                    >
                                        <div className="flex items-center gap-3 font-medium text-zinc-700">
                                            {selectedOption.icon}
                                            {selectedOption.l}
                                        </div>
                                        <ChevronDown size={14} className={cn("text-zinc-400 transition-transform", isDropdownOpen && "rotate-180 text-red-500")} />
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
                                                                "w-full flex items-center gap-3 px-3 py-3.5 rounded-lg text-xs font-medium transition-colors cursor-pointer",
                                                                retention === opt.v ? "bg-red-50 text-red-600 shadow-sm" : "text-zinc-600 hover:bg-zinc-50"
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

                    <div className="p-4 sm:px-6 sm:py-4 bg-zinc-50 border-t border-zinc-100 flex items-center justify-end gap-3 rounded-b-2xl shrink-0">
                        <Button variant="secondary" onClick={onClose} disabled={isDeleting}>
                            Batal
                        </Button>
                        <Button
                            variant="danger"
                            onClick={handleCleanup}
                            disabled={isDeleting || (retention === "0" && confirmText !== requiredPhrase)}
                            className="gap-2 px-6 min-w-[140px]"
                        >
                            {isDeleting ? (
                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                <Trash2 size={16} />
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

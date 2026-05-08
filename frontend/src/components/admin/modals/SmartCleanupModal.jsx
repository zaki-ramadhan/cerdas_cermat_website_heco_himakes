import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, X, Trash2, ShieldAlert, Copy } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { copyToClipboard } from "@/utils/utils";
import api from "@/api/axios";
import { toast } from "react-toastify";
import { useEscapeToClose } from "@/hooks/useEscapeToClose";

const SmartCleanupModal = ({ isOpen, onClose, onCleanupSuccess, selectedOption, endpoint, confirmPhrase = "SAYA YAKIN" }) => {
    const [confirmText, setConfirmText] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);

    useEscapeToClose(isOpen, onClose, { disabled: isDeleting });

    const handleCleanup = async () => {
        if (confirmText !== confirmPhrase) {
            toast.error("Kalimat konfirmasi tidak sesuai.");
            return;
        }

        setIsDeleting(true);
        try {
            const res = await api.delete(endpoint, { data: { type: selectedOption?.v } });
            toast.success(res.data.message || "Data berhasil dibersihkan");
            onCleanupSuccess();
            onClose();
            setConfirmText("");
        } catch (err) {
            toast.error(err.response?.data?.message || "Terjadi kesalahan sistem");
        } finally {
            setIsDeleting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6">
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-zinc-900/60 backdrop-blur-sm" />
                
                <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-zinc-200 overflow-hidden">
                    <div className="p-8">
                        <div className="flex items-center justify-between mb-8">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 flex items-center justify-center bg-red-50 border border-red-100 rounded-2xl shadow-sm text-red-600">
                                    <Trash2 size={22} />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-zinc-900 tracking-tight leading-none">Konfirmasi Pembersihan</h3>
                                    <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-widest mt-1.5">{selectedOption?.l}</p>
                                </div>
                            </div>
                            <button onClick={onClose} className="p-2 hover:bg-zinc-50 rounded-xl transition-colors cursor-pointer text-zinc-400 hover:text-zinc-900"><X size={20} /></button>
                        </div>

                        <div className="space-y-8">
                            <div className="p-5 bg-amber-50/30 border border-amber-100/50 rounded-2xl flex gap-4">
                                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                                <p className="text-[12px] leading-relaxed text-amber-900/80 font-medium text-left">
                                    Anda akan menghapus data secara permanen berdasarkan kriteria yang dipilih. Tindakan ini tidak dapat dibatalkan.
                                </p>
                            </div>

                            <div className="pt-2">
                                <div className="bg-zinc-50 border border-zinc-100 rounded-2xl p-5 space-y-4">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.1em]">Konfirmasi Manual</span>
                                        <button onClick={() => { copyToClipboard(confirmPhrase); toast.success("Teks disalin"); }} className="text-[10px] font-bold text-zinc-900 hover:underline flex items-center gap-1.5"><Copy size={10} /> Salin Teks</button>
                                    </div>
                                    <div className="bg-white border border-zinc-200 rounded-xl px-4 py-3 shadow-sm select-all">
                                        <p className="font-mono text-xs text-zinc-900 font-bold text-center tracking-tight">{confirmPhrase}</p>
                                    </div>
                                    <Input value={confirmText} onChange={(e) => setConfirmText(e.target.value.toUpperCase())} placeholder="Ketik di sini..." className="h-12 border-zinc-200 focus:border-zinc-900 focus:ring-zinc-900/5 text-center text-zinc-900 text-xs font-black tracking-widest placeholder:text-zinc-300 placeholder:font-medium placeholder:tracking-normal" />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="p-6 bg-zinc-50 border-t border-zinc-100 flex items-center justify-end gap-3 px-8">
                        <button onClick={onClose} disabled={isDeleting} className="px-6 py-2.5 text-xs font-bold text-zinc-500 hover:text-zinc-900 transition-colors disabled:opacity-50 cursor-pointer">Batal</button>
                        <Button variant="danger" size="md" onClick={handleCleanup} disabled={isDeleting || confirmText !== confirmPhrase} className="h-11 gap-3 px-8 rounded-2xl shadow-lg shadow-red-500/10 font-bold text-xs uppercase tracking-wider">
                            {isDeleting ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Trash2 size={14} />}
                            Hapus Sekarang
                        </Button>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

export default SmartCleanupModal;

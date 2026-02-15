import React from "react";
import { motion } from "framer-motion";
import { Zap } from "lucide-react";

const AccessCodesWarning = ({ data = [], loading, isInitialized, debouncedSearch }) => {
    if (data && data?.length > 0 && !data.some(c => c.is_active) && !loading && isInitialized && debouncedSearch === "") {
        return (
            <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-amber-50 border border-amber-100 p-5 rounded-xl flex flex-col sm:flex-row sm:items-center gap-5"
            >
                <div className="flex items-center gap-4 flex-1">
                    <div className="bg-amber-100 p-2.5 rounded-lg text-amber-600 shrink-0">
                        <Zap size={22} fill="currentColor" />
                    </div>
                    <div>
                        <h4 className="text-sm font-bold text-amber-900 tracking-tight">Otomatisasi Pengiriman Mati</h4>
                        <p className="text-xs text-amber-700 font-medium mt-0.5">Tidak ada kode yang aktif.</p>
                    </div>
                </div>
                <div className="inline-flex items-center gap-2.5 px-4 py-2 bg-amber-100/50 rounded-lg border border-amber-200/50">
                    <div className="w-2 h-2 rounded-full bg-amber-500" />
                    <p className="text-[10px] font-black text-amber-800 uppercase tracking-widest">
                        Aktifkan salah satu kode di bawah
                    </p>
                </div>
            </motion.div>
        );
    }
    return null;
};

export default AccessCodesWarning;

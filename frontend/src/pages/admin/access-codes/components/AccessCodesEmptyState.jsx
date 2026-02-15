import React from "react";
import { motion } from "framer-motion";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui";

const AccessCodesEmptyState = ({ loading, isInitialized, debouncedSearch, filterStatus, dataLength, onAdd }) => {
    if (dataLength === 0 && !loading && isInitialized && debouncedSearch === "" && filterStatus === "all") {
        return (
            <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-50 border border-red-100 p-5 rounded-xl flex flex-col sm:flex-row sm:items-center gap-5"
            >
                <div className="flex items-center gap-4 flex-1">
                    <div className="bg-red-100 p-2.5 rounded-lg text-red-600 shrink-0">
                        <ShieldAlert size={22} />
                    </div>
                    <div>
                        <h4 className="text-sm font-bold text-red-900 tracking-tight">Peringatan Kritikal</h4>
                        <p className="text-xs text-red-600 font-medium mt-0.5">Sistem belum memiliki kode akses.</p>
                    </div>
                </div>
                <Button
                    variant="danger"
                    disabled={loading}
                    onClick={onAdd}
                    size="sm"
                    className="font-bold text-[10px] uppercase h-10 px-6 rounded-lg shadow-none enabled:active:scale-95 shrink-0 border-0"
                >
                    Buat Kode Pertama
                </Button>
            </motion.div>
        );
    }
    return null;
};

export default AccessCodesEmptyState;

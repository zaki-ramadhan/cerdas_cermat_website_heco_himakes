import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui";

const SettingsError = ({ onRetry }) => {
    return (
        <div className="h-[60vh] flex flex-col items-center justify-center gap-6 animate-in fade-in duration-500">
            <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center border border-red-100 shadow-sm">
                <AlertCircle size={40} className="text-red-500" />
            </div>
            <div className="text-center space-y-2 max-w-sm">
                <h3 className="text-xl font-bold text-zinc-900">Gagal Memuat Data</h3>
                <p className="text-zinc-500 text-sm leading-relaxed">
                    Terjadi kesalahan saat mengambil konfigurasi sistem. Silakan periksa koneksi internet Anda dan coba lagi.
                </p>
            </div>
            <Button
                onClick={onRetry}
                className="bg-zinc-900 text-white hover:bg-zinc-800 min-w-[140px] shadow-lg shadow-zinc-200"
            >
                <RefreshCw size={16} className="mr-2" />
                Coba Lagi
            </Button>
        </div>
    );
};

export default SettingsError;

import React from "react";
import { Zap } from "lucide-react";

const AccessCodesInfo = () => {
    return (
        <div className="bg-amber-50/50 border border-amber-100 rounded-xl p-5 flex gap-4 mt-4">
            <div className="p-2 bg-amber-100 rounded-lg text-amber-600 shrink-0 h-fit">
                <Zap size={20} fill="currentColor" />
            </div>
            <div className="space-y-1">
                <h4 className="text-sm font-bold text-amber-900">Informasi Fitur Auto-Send</h4>
                <p className="text-xs text-amber-700 leading-relaxed">
                    Kode yang ditandai dengan label <strong>AUTO-SEND</strong> (ikon petir aktif) adalah kode tunggal yang dipilih sistem untuk
                    <strong> dikirimkan secara otomatis</strong> ke email peserta. Pengiriman dipicu saat peserta melakukan verifikasi email atau saat mereka masuk ke akun (login).
                    Hanya diperbolehkan satu kode aktif dalam satu waktu untuk menjaga integritas sistem.
                </p>
            </div>
        </div>
    );
};

export default AccessCodesInfo;

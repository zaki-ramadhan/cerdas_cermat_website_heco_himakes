import React from "react";
import { WifiOff, RefreshCw, ShieldAlert } from "lucide-react";
import { BaseModal } from "@/components/ui";
import {
    participantMicroLabelClass,
    participantMicroTextClass,
} from "@/utils/participantTypography";

const formatSeconds = (totalSeconds = 0) => {
    const s = Math.max(0, Number(totalSeconds) || 0);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
};

const OfflineLockModal = ({
    isOpen,
    offlineSeconds = 0,
    graceSeconds = 45,
    graceRemaining = 0,
    hasGraceExpired = false,
    queuedFinishState = null
}) => {
    const isQueuedFinish = !!queuedFinishState;
    const shouldAutoFinish = hasGraceExpired || queuedFinishState?.status === 'forced_submitted';

    return (
        <BaseModal
            isOpen={isOpen}
            onClose={null}
            title={isQueuedFinish ? "Menyelesaikan Ujian" : "Koneksi Terputus"}
            icon={isQueuedFinish ? ShieldAlert : WifiOff}
            iconClassName={isQueuedFinish ? "bg-amber-50 text-amber-600" : "bg-red-50 text-red-600"}
            showCloseButton={false}
            maxWidth="max-w-[440px]"
        >
            <div className="space-y-4">
                <p className="text-sm text-zinc-600 leading-relaxed">
                    {isQueuedFinish
                        ? <>Koneksi sudah kembali atau sedang dipulihkan. Sistem sedang menyelesaikan ujian Anda secara otomatis agar sesi tidak nyangkut.</>
                        : shouldAutoFinish
                            ? <>Koneksi internet Anda terputus terlalu lama. Untuk menjaga integritas sesi, ujian akan diselesaikan otomatis begitu koneksi kembali. Ini <span className="font-semibold text-zinc-900">bukan diskualifikasi</span>.</>
                            : <>Sistem mendeteksi koneksi internet Anda sedang terputus. Untuk mencegah jawaban tidak tersimpan, ujian dikunci sementara sampai koneksi kembali normal.</>}
                    <span className="font-semibold text-zinc-900"> Waktu ujian tetap berjalan.</span>
                </p>

                <div className="bg-zinc-50 border border-zinc-100 rounded-xl p-4 flex items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                        <div className={`${participantMicroLabelClass} text-zinc-500 flex items-center gap-2`}>
                            <RefreshCw className="w-4 h-4 text-red-600" />
                            Durasi Offline
                        </div>
                        <p className="text-xs text-zinc-600">
                            Jangan refresh/keluar halaman saat ini.
                        </p>
                    </div>
                    <div className="text-lg font-bold text-zinc-900 tabular-nums shrink-0">
                        {formatSeconds(offlineSeconds)}
                    </div>
                </div>

                <div className={`border rounded-xl p-4 space-y-2 ${shouldAutoFinish ? "bg-amber-50 border-amber-200" : "bg-white border-zinc-200"}`}>
                    <p className={`${participantMicroLabelClass} text-zinc-500`}>
                        {shouldAutoFinish ? "Status Penyelesaian" : "Batas Aman Offline"}
                    </p>
                    <div className="flex items-center justify-between gap-4">
                        <p className={`text-zinc-600 leading-relaxed ${participantMicroTextClass}`}>
                            {shouldAutoFinish
                                ? "Begitu koneksi stabil, sistem akan langsung menyimpan dan menutup sesi ujian."
                                : `Jika offline melebihi ${formatSeconds(graceSeconds)}, sesi akan selesai otomatis untuk mencegah penyalahgunaan dan attempt nyangkut.`}
                        </p>
                        <div className={`text-sm font-bold tabular-nums shrink-0 ${shouldAutoFinish ? "text-amber-700" : "text-zinc-900"}`}>
                            {shouldAutoFinish ? "Siap submit" : formatSeconds(graceRemaining)}
                        </div>
                    </div>
                </div>

                <div className="bg-white border border-zinc-200 rounded-xl p-4 space-y-2">
                    <p className={`${participantMicroLabelClass} text-zinc-500`}>
                        Tips Cepat
                    </p>
                    <ul className={`text-zinc-600 leading-relaxed list-disc list-inside space-y-1 ${participantMicroTextClass}`}>
                        <li>Aktifkan data/WiFi kembali lalu tunggu beberapa detik.</li>
                        <li>Jika memakai hotspot, pastikan sinyal stabil.</li>
                        <li>Jawaban yang sudah sempat tersimpan tetap dihitung oleh sistem.</li>
                    </ul>
                </div>
            </div>
        </BaseModal>
    );
};

export default OfflineLockModal;

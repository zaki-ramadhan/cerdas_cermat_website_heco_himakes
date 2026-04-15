import React from "react";
import { AlertTriangle, LampDesk } from "lucide-react";
import { BaseModal } from "@/components/ui";
import {
    participantMicroLabelClass,
    participantMicroTextClass,
} from "@/utils/participantTypography";

const LowLightLockModal = ({ isOpen }) => {
    return (
        <BaseModal
            isOpen={isOpen}
            onClose={null}
            title="Pencahayaan Kurang"
            icon={AlertTriangle}
            iconClassName="bg-amber-50 text-amber-600"
            showCloseButton={false}
            maxWidth="max-w-[420px]"
        >
            <div className="space-y-4">
                <p className="text-sm text-zinc-600 leading-relaxed">
                    Kamera Anda terdeteksi terlalu gelap. Ujian dikunci sementara sampai pencahayaan kembali normal.
                    <span className="font-semibold text-zinc-900"> Waktu ujian tetap berjalan.</span>
                </p>

                <div className="bg-zinc-50 border border-zinc-100 rounded-xl p-4 space-y-2">
                    <div className={`${participantMicroLabelClass} text-zinc-500 flex items-center gap-2`}>
                        <LampDesk className="w-4 h-4 text-amber-600" />
                        Langkah Cepat
                    </div>
                    <ul className={`text-zinc-600 leading-relaxed list-disc list-inside space-y-1 ${participantMicroTextClass}`}>
                        <li>Nyalakan lampu / hadap ke sumber cahaya.</li>
                        <li>Pastikan wajah terlihat jelas di kamera.</li>
                        <li>Bersihkan lensa kamera jika buram.</li>
                    </ul>
                </div>

                <div className={`text-zinc-500 ${participantMicroTextClass}`}>
                    Modal ini akan tertutup otomatis ketika pencahayaan sudah normal kembali.
                </div>
            </div>
        </BaseModal>
    );
};

export default LowLightLockModal;

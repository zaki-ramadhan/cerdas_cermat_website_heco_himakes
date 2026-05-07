import React from 'react';
import { ShieldAlert, TimerReset, UserX } from 'lucide-react';
import { Button, BaseModal } from '@/components/ui';

const MODAL_COPY = {
    idle_timeout: {
        title: "Sesi Login Berakhir",
        message: "Anda keluar otomatis karena tidak ada aktivitas dalam waktu lama. Masuk kembali untuk melanjutkan pekerjaan Anda.",
        icon: TimerReset,
        iconClassName: "bg-amber-50 text-amber-600",
    },
    session_conflict: {
        title: "Sesi Digantikan",
        message: "Akun ini baru saja dipakai masuk dari sesi lain. Untuk keamanan, sesi pada perangkat ini dihentikan.",
        icon: UserX,
        iconClassName: "bg-red-50 text-red-500",
    },
    session_revoked: {
        title: "Sesi Tidak Lagi Valid",
        message: "Akses login Anda tidak lagi valid. Hal ini biasanya terjadi karena login ulang di perangkat lain atau token sesi sudah dicabut.",
        icon: ShieldAlert,
        iconClassName: "bg-red-50 text-red-500",
    },
};

const SessionExpiredModal = ({ isOpen, state, onConfirm, onClose }) => {
    const content = MODAL_COPY[state?.reason] || MODAL_COPY.session_revoked;

    return (
        <BaseModal
            isOpen={isOpen}
            onClose={onClose}
            title={content.title}
            icon={content.icon}
            iconClassName={content.iconClassName}
            maxWidth="max-w-md"
        >
            <div className="mb-6 flex flex-col items-center text-center">
                <p className="text-sm text-zinc-500 leading-relaxed px-4">
                    {content.message}
                </p>
            </div>

            <div className="py-4 pt-2 flex items-center justify-end border-t border-zinc-100 -mx-6 px-6">
                <Button
                    onClick={onConfirm}
                    variant="dark"
                    className="w-full font-bold h-11 rounded-lg shadow-md active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                >
                    Masuk Kembali
                </Button>
            </div>
        </BaseModal>
    );
};

export default SessionExpiredModal;

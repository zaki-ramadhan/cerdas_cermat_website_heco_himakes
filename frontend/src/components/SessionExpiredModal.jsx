import React from 'react';
import { LogOut, ShieldAlert } from 'lucide-react';
import { Button, BaseModal } from '@/components/ui';

const SessionExpiredModal = ({ isOpen, onConfirm, onClose }) => {
    return (
        <BaseModal
            isOpen={isOpen}
            onClose={onClose}
            title="Sesi Berakhir"
            icon={ShieldAlert}
            iconClassName="bg-red-50 text-red-500"
            maxWidth="max-w-md"
        >
            <div className="mb-6 flex flex-col items-center text-center">
                <p className="text-sm text-zinc-500 leading-relaxed px-4">
                    Maaf, sesi Anda telah berakhir demi keamanan data. Hal ini bisa terjadi karena adanya pembaruan akses akun oleh Administrator atau waktu tunggu (idle) yang terlalu lama.
                </p>
            </div>

            <div className="py-4 pt-2 flex items-center justify-end border-t border-zinc-100 -mx-6 px-6">
                <Button
                    onClick={onConfirm}
                    variant="dark"
                    className="w-full font-bold h-11 rounded-xl shadow-md active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                >
                    {/* <LogOut size={18} /> */}
                    Masuk Kembali
                </Button>
            </div>
        </BaseModal>
    );
};

export default SessionExpiredModal;

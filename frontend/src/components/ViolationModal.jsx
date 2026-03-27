import React from 'react';
import { ShieldAlert, AlertTriangle } from 'lucide-react';
import { Button, BaseModal } from '@/components/ui';
import { cn } from '@/utils/utils';

const ViolationModal = ({
    isOpen,
    violationCount,
    message,
    onAcknowledge,
    isDisqualified = false,
    redirectTimer = 0,
    absentSeconds = 0
}) => {
    const isCritical = violationCount >= 2 || isDisqualified || absentSeconds > 2;
    const title = isDisqualified ? 'Diskualifikasi Peserta' : (absentSeconds > 2) ? 'Peringatan Absensi' : 'Peringatan Sistem';
    const Icon = isCritical ? ShieldAlert : AlertTriangle;
    const iconClassName = isCritical ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-600";

    return (
        <BaseModal
            isOpen={isOpen}
            onClose={null}
            title={title}
            icon={Icon}
            iconClassName={iconClassName}
            showCloseButton={false}
            maxWidth="max-w-[420px]"
        >
            <div className="mb-4">
                <p className="text-sm text-zinc-500 leading-relaxed wrap-break-word">
                    {(absentSeconds > 2 && !isDisqualified)
                        ? "Sistem mendeteksi Anda meninggalkan halaman ujian. Mohon segera kembali ke halaman ujian."
                        : message}
                </p>

                <div className="mt-6 space-y-4">
                    {(absentSeconds > 2 && !isDisqualified) && (
                        <div className="bg-red-50 rounded-xl p-4 border border-red-100 flex items-center justify-between">
                            <span className="text-xs font-bold text-red-700 uppercase tracking-wider">Waktu Tersisa</span>
                            <span className="text-2xl font-bold text-red-600 font-mono">{Math.max(0, 12 - absentSeconds)}s</span>
                        </div>
                    )}

                    {!isDisqualified && absentSeconds <= 2 && (
                        <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-3">
                            <div className="flex items-center justify-between text-[11px] text-slate-500 font-bold uppercase tracking-wider">
                                <span>Akumulasi Pelanggaran</span>
                                <span className={cn(violationCount >= 2 ? "text-red-600" : "text-amber-600")}>
                                    {violationCount} / 3
                                </span>
                            </div>
                            <div className="flex gap-2">
                                {[1, 2, 3].map((step) => (
                                    <div
                                        key={step}
                                        className={cn(
                                            "h-2 flex-1 rounded-full transition-all duration-500",
                                            violationCount >= step
                                                ? (violationCount >= 2 ? "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.4)]" : "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.4)]")
                                                : "bg-slate-200"
                                        )}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div className="py-4 pt-2 flex flex-col sm:flex-row items-center gap-3 justify-end border-t border-zinc-100 -mx-6 px-6">
                <div className="flex items-center gap-3 w-full sm:w-auto">
                    {isDisqualified && redirectTimer > 0 && (
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-tight mr-auto sm:mr-0">
                            Keluar dalam {redirectTimer}s
                        </span>
                    )}
                    <Button
                        onClick={onAcknowledge}
                        variant={isCritical ? "danger" : "dark"}
                        className="w-full sm:w-auto min-w-35 font-bold h-10 text-[13px] shadow-sm"
                    >
                        {isDisqualified ? 'Keluar Sekarang' : (absentSeconds > 2) ? 'Saya Kembali' : 'Saya Mengerti'}
                    </Button>
                </div>
            </div>
        </BaseModal>
    );
};

export default ViolationModal;

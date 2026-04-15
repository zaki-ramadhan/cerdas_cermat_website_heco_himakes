import React from "react";
import ViolationModal from "@/components/ViolationModal";
import ConfirmModal from "@/components/ConfirmModal";
import LowLightLockModal from "@/components/LowLightLockModal";
import OfflineLockModal from "@/components/OfflineLockModal";

const ExamModals = ({
    isViolationModalOpen, isDisqualified, absentSeconds, violationCountDisplay, violationMessage, onViolationAcknowledge,
    isLowLightLockOpen,
    isOfflineLockOpen, offlineSeconds, offlineGraceSeconds, offlineGraceRemaining, hasOfflineGraceExpired, queuedFinishState,
    isConfirmOpen, setIsConfirmOpen, confirmMessage, onAutoSubmit,
    isDownloadModalOpen, onDownloadCancel, onDownloadConfirm,
    shouldShowAbsentViolation
}) => {
    const visibleAbsentSeconds = shouldShowAbsentViolation ? absentSeconds : 0;

    return (
        <>
            <ViolationModal 
                isOpen={isViolationModalOpen || isDisqualified || visibleAbsentSeconds > 0} 
                violationCount={isDisqualified ? 3 : violationCountDisplay} 
                message={isDisqualified ? "Sesi ujian Anda telah dihentikan otomatis karena pelanggaran serius terhadap tata tertib." : violationMessage} 
                onAcknowledge={onViolationAcknowledge} 
                isDisqualified={isDisqualified}
                absentSeconds={visibleAbsentSeconds}
            />
            <LowLightLockModal isOpen={!!isLowLightLockOpen} />
            <OfflineLockModal
                isOpen={!!isOfflineLockOpen}
                offlineSeconds={offlineSeconds}
                graceSeconds={offlineGraceSeconds}
                graceRemaining={offlineGraceRemaining}
                hasGraceExpired={hasOfflineGraceExpired}
                queuedFinishState={queuedFinishState}
            />
            <ConfirmModal 
                isOpen={isConfirmOpen} 
                onClose={() => setIsConfirmOpen(false)} 
                onConfirm={() => {
                    setIsConfirmOpen(false);
                    onAutoSubmit();
                }} 
                title="Selesaikan Ujian?" 
                message={confirmMessage} 
                confirmText="Ya, Selesai" 
                cancelText="Cek Lagi" 
                type="warning" 
            />
            <ConfirmModal 
                isOpen={isDownloadModalOpen} 
                onClose={onDownloadCancel} 
                onConfirm={onDownloadConfirm} 
                title="Simpan Rekaman?" 
                message="Unduh rekaman video sebagai bukti?" 
                confirmText="Unduh" 
                cancelText="Lewati" 
                type="info" 
            />
        </>
    );
};

export default ExamModals;

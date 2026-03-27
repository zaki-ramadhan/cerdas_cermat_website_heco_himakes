import React from "react";
import ViolationModal from "@/components/ViolationModal";
import ConfirmModal from "@/components/ConfirmModal";

const ExamModals = ({
    isViolationModalOpen, isDisqualified, absentSeconds, violationCountDisplay, violationMessage, onViolationAcknowledge, disqualifiedExitTimer,
    isConfirmOpen, setIsConfirmOpen, confirmMessage, onAutoSubmit,
    isDownloadModalOpen, onDownloadCancel, onDownloadConfirm,
    isSimulation
}) => {
    return (
        <>
            <ViolationModal 
                isOpen={isViolationModalOpen || isDisqualified || (!isSimulation && absentSeconds > 0)} 
                violationCount={isDisqualified ? 3 : violationCountDisplay} 
                message={isDisqualified ? "Sesi ujian Anda telah dihentikan otomatis karena pelanggaran serius terhadap tata tertib." : violationMessage} 
                onAcknowledge={onViolationAcknowledge} 
                isDisqualified={isDisqualified}
                redirectTimer={disqualifiedExitTimer}
                absentSeconds={isSimulation ? 0 : absentSeconds}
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

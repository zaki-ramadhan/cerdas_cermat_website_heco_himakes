import React from "react";
import ConfirmModal from "@/components/ConfirmModal";

const TrashCleanupModal = ({ trash, targetName = "data" }) => {
    const isRestoreAll = trash.selectedCleanupOpt?.v === 'restore_all';
    const isEmptyTrash = trash.selectedCleanupOpt?.v === 'all_trash';
    const actionTitle = isRestoreAll
        ? "Pulihkan Semua Data?"
        : isEmptyTrash
            ? "Kosongkan Tempat Sampah?"
            : `Hapus ${targetName}?`;
    const actionMessage = isRestoreAll
        ? `Apakah Anda yakin ingin memulihkan seluruh ${targetName} dari tempat sampah kembali ke daftar aktif?`
        : isEmptyTrash
            ? `Apakah Anda yakin ingin menghapus permanen seluruh ${targetName} yang ada di tempat sampah?`
            : `Apakah Anda yakin ingin menghapus ${targetName} dengan kriteria ${trash.selectedCleanupOpt?.l}? Tindakan ini bersifat permanen.`;

    return (
        <ConfirmModal
            isOpen={trash.isCleanupOpen}
            onClose={() => trash.setIsCleanupOpen(false)}
            onConfirm={trash.handleCleanupExecute}
            title={actionTitle}
            message={
                isRestoreAll ? (
                    <span>{actionMessage}</span>
                ) : isEmptyTrash ? (
                    <span>{actionMessage}</span>
                ) : (
                    <span>
                        Apakah Anda yakin ingin menghapus <strong>{targetName}</strong> dengan kriteria{" "}
                        <strong>{trash.selectedCleanupOpt?.l}</strong>? Tindakan ini bersifat permanen.
                    </span>
                )
            }
            confirmText={trash.isProcessing ? "Memproses..." : (isRestoreAll ? "Ya, Pulihkan Semua" : "Ya, Hapus Sekarang")}
            type={isRestoreAll ? "success" : "danger"}
            footerNote={isRestoreAll ? "Data akan kembali aktif dan dapat digunakan." : "Tindakan ini bersifat permanen dan data tidak dapat dipulihkan kembali."}
        />
    );
};

export default TrashCleanupModal;

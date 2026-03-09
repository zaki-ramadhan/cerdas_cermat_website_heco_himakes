import React from "react";
import ConfirmModal from "@/components/ConfirmModal";

const TrashCleanupModal = ({ trash, targetName = "data" }) => {
    const isRestoreAll = trash.selectedCleanupOpt?.v === 'restore_all';

    return (
        <ConfirmModal
            isOpen={trash.isCleanupOpen}
            onClose={() => trash.setIsCleanupOpen(false)}
            onConfirm={trash.handleCleanupExecute}
            title={isRestoreAll ? "Pulihkan Semua Data?" : `Bersihkan ${trash.selectedCleanupOpt?.l}`}
            message={
                <span>
                    {isRestoreAll
                        ? `Apakah Anda yakin ingin memulihkan seluruh ${targetName} di tempat sampah kembali ke daftar aktif?`
                        : <>Apakah Anda yakin ingin menghapus ${targetName} dengan kriteria <strong>{trash.selectedCleanupOpt?.l}</strong>? Tindakan ini bersifat permanen.</>
                    }
                </span>
            }
            confirmText={trash.isProcessing ? "Memproses..." : (isRestoreAll ? "Ya, Pulihkan Semua" : "Ya, Hapus Sekarang")}
            type={isRestoreAll ? "success" : "danger"}
            footerNote={isRestoreAll ? "Data akan kembali aktif dan dapat digunakan." : "Tindakan ini bersifat permanen dan data tidak dapat dipulihkan kembali."}
        />
    );
};

export default TrashCleanupModal;

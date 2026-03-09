import React, { useState } from "react";
import { toast } from "react-toastify";
import { Info } from "lucide-react";
import api from "@/api/axios";
import { downloadBlob } from "@/utils/fileUtils";

export const useParticipantsActions = (fetchData, askConfirmation, showProcessInfo) => {
    const [isDeleteProcessing, setIsDeleteProcessing] = useState(false);

    const handleDelete = (id, data, isTrashMode = false) => {
        if (isDeleteProcessing) return;
        const item = data.find(p => p.id === id);

        if (!isTrashMode && item?.latest_exam_attempt?.status === "in_progress") {
            toast.info("Peserta sedang mengerjakan ujian. Penghapusan dinonaktifkan.");
            return;
        }

        const softDeleteConfig = {
            title: "Pindahkan ke Sampah?",
            message: (
                <div className="space-y-3">
                    <p>Akun <strong>{item?.name}</strong> akan dinonaktifkan sementara dan dipindahkan ke tempat sampah.</p>
                    <div className="flex items-start gap-2 rounded-lg border border-amber-100 bg-amber-50/60 px-3 py-2 text-xs text-amber-700 font-medium">
                        <Info size={14} className="mt-0.5 shrink-0" />
                        <span>Sistem akan mengirim email pemberitahuan kepada peserta sebelum data diproses.</span>
                    </div>
                </div>
            ),
            confirmText: "Ya, Pindahkan",
            type: "warning"
        };

        const permanentDeleteConfig = {
            title: "Hapus Permanen?",
            message: (
                <div className="space-y-3">
                    <p>Menghapus <strong>{item?.name}</strong> akan melenyapkan seluruh data akun dan <strong>riwayat skor ujian</strong> secara permanen.</p>
                    <div className="flex items-start gap-2 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-700 font-medium">
                        <Info size={14} className="mt-0.5 shrink-0" />
                        <span>Tindakan ini tidak dapat dibatalkan. Data akan hilang selamanya.</span>
                    </div>
                </div>
            ),
            confirmText: "Ya, Hapus Selamanya",
            type: "danger"
        };

        const config = isTrashMode ? permanentDeleteConfig : softDeleteConfig;

        askConfirmation(
            async () => {
                const toastId = toast.loading(isTrashMode ? "Menghapus permanen..." : "Memindahkan ke sampah...");
                try {
                    setIsDeleteProcessing(true);
                    if (isTrashMode) {
                        await api.delete(`/admin/participants/${id}?force=true`);
                        toast.update(toastId, { render: "Peserta dihapus permanen.", type: "success", isLoading: false, autoClose: 3000 });
                    } else {
                        await api.post(`/admin/participants/delete-with-email/${id}`);
                        toast.update(toastId, { render: "Berhasil dipindahkan ke sampah & Email dijadwalkan.", type: "success", isLoading: false, autoClose: 4000 });
                    }
                    fetchData();
                } catch (error) {
                    toast.update(toastId, {
                        render: error.response?.data?.message || "Gagal memproses permintaan.",
                        type: "error",
                        isLoading: false,
                        autoClose: 3000
                    });
                } finally {
                    setIsDeleteProcessing(false);
                }
            },
            config
        );
    };

    const handleRestore = async (id) => {
        const toastId = toast.loading("Memulihkan peserta...");
        try {
            await api.post(`/admin/participants/restore/${id}`);
            toast.update(toastId, { render: "Peserta berhasil dipulihkan.", type: "success", isLoading: false, autoClose: 3000 });
            fetchData();
        } catch (error) {
            console.error("Restore Error:", error);
            toast.update(toastId, {
                render: error.response?.data?.message || "Gagal memulihkan peserta.",
                type: "error",
                isLoading: false,
                autoClose: 3000
            });
        }
    };

    const handleExportParticipants = async () => {
        const toastId = toast.loading("Menyiapkan data peserta...");
        try {
            const response = await api.get("/admin/participants/export", {
                responseType: "blob",
                headers: { Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
            });
            downloadBlob(response, `Data_Peserta_HECO_${new Date().toISOString().split("T")[0]}.xlsx`);
            toast.update(toastId, { render: "Data peserta berhasil diekspor.", type: "success", isLoading: false, autoClose: 3000 });
        } catch (err) {
            toast.update(toastId, { render: "Gagal mengekspor data peserta.", type: "error", isLoading: false, autoClose: 3000 });
        }
    };

    return { handleDelete, handleExportParticipants, handleRestore, isDeleteProcessing };
};

import React, { useState } from "react";
import { toast } from "react-toastify";
import { Info } from "lucide-react";
import api from "@/api/axios";
import { downloadBlob } from "@/utils/fileUtils";

export const useParticipantsActions = (fetchData, askConfirmation, showProcessInfo) => {
    const [isDeleteProcessing, setIsDeleteProcessing] = useState(false);
    const [isBulkDeleteProcessing, setIsBulkDeleteProcessing] = useState(false);

    const handleDelete = (id, data) => {
        if (isDeleteProcessing) return;
        const item = data.find(p => p.id === id);
        if (item?.latest_exam_attempt?.status === "in_progress") {
            toast.info("Peserta sedang mengerjakan ujian. Penghapusan dinonaktifkan.");
            return;
        }
        askConfirmation(
            async () => {
                const toastId = toast.loading("Menjadwalkan penghapusan peserta...");
                try {
                    setIsDeleteProcessing(true);
                    const res = await api.post(`/admin/participants/delete-with-email/${id}`);
                    toast.update(toastId, {
                        render: "Penghapusan dijadwalkan. Email akan dikirim segera.",
                        type: "success",
                        isLoading: false,
                        autoClose: 4000,
                    });
                    showProcessInfo?.("Sistem akan mengirim email konfirmasi sebelum data benar-benar dihapus.");
                    fetchData();
                } catch (error) {
                    toast.update(toastId, { 
                        render: error.response?.data?.message || "Gagal menjadwalkan penghapusan.", 
                        type: "error", 
                        isLoading: false, 
                        autoClose: 3000 
                    });
                } finally {
                    setIsDeleteProcessing(false);
                }
            },
            {
                title: "Hapus Peserta Ini?",
                message: (
                    <div className="space-y-3">
                        <p>Menghapus <strong>{item?.name}</strong> akan melenyapkan seluruh data akun dan <strong>riwayat skor ujian</strong> secara permanen.</p>
                        <div className="flex items-start gap-2 rounded-lg border border-amber-100 bg-amber-50/60 px-3 py-2 text-xs text-amber-700 font-medium">
                            <Info size={14} className="mt-0.5 shrink-0" />
                            <span>Email pemberitahuan akan dikirim terlebih dahulu sebelum sistem menghapus akun secara otomatis.</span>
                        </div>
                    </div>
                ),
                confirmText: "Ya, Hapus & Kirim Email",
                type: "danger",
            }
        );
    };

    const handleBulkDelete = async (selectedIds, data, setSelectedIds, setIsBulkMode, type = "delete") => {
        if (isBulkDeleteProcessing || selectedIds.length === 0) return;
        
        const isDelete = type === "delete";
        const inProgressItems = data.filter(d => selectedIds.includes(d.id) && d.latest_exam_attempt?.status === "in_progress");
        const deletableIds = selectedIds.filter(id => !inProgressItems.some(item => item.id === id));

        const confirmMessage = isDelete ? (
            <div className="space-y-2">
                <p>Anda akan menghapus <strong>{selectedIds.length} peserta</strong> secara massal.</p>
                {inProgressItems.length > 0 && (
                    <p className="text-xs text-red-600 font-bold underline decoration-red-200 underline-offset-2 italic">
                        Perhatian: {inProgressItems.length} peserta sedang ujian dan akan otomatis dilewati.
                    </p>
                )}
            </div>
        ) : (
            <p>Seluruh progres pengerjaan untuk <strong>{selectedIds.length} peserta</strong> akan direset. Mereka wajib mengulang dari nol.</p>
        );

        askConfirmation(
            async () => {
                const loadToast = toast.loading(`${isDelete ? "Menjadwalkan penghapusan" : "Mereset"} ${selectedIds.length} data...`);
                try {
                    if (isDelete) {
                        if (deletableIds.length === 0) {
                            toast.update(loadToast, { render: "Tidak ada peserta yang bisa dihapus saat ini.", type: "info", isLoading: false, autoClose: 3000 });
                            return;
                        }
                        setIsBulkDeleteProcessing(true);
                        await api.post("/admin/participants/bulk-delete-with-email", { ids: deletableIds });
                        toast.update(loadToast, {
                            render: `Penghapusan massal berhasil dijadwalkan.`,
                            type: "success",
                            isLoading: false,
                            autoClose: 4000,
                        });
                    } else {
                        await api.post("/admin/bulk-action", { type, target: "participants", ids: selectedIds });
                        toast.update(loadToast, { render: "Progres pengerjaan peserta berhasil direset.", type: "success", isLoading: false, autoClose: 3000 });
                    }
                    setSelectedIds([]);
                    setIsBulkMode(false);
                    fetchData();
                } catch (err) {
                    toast.update(loadToast, { render: "Terjadi kesalahan saat memproses aksi massal.", type: "error", isLoading: false, autoClose: 3000 });
                } finally {
                    setIsBulkDeleteProcessing(false);
                }
            },
            {
                title: isDelete ? `Hapus ${selectedIds.length} Peserta?` : `Reset ${selectedIds.length} Peserta?`,
                message: confirmMessage,
                confirmText: isDelete ? "Ya, Hapus Semua" : "Ya, Reset Progres",
                type: isDelete ? "danger" : "warning",
            }
        );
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

    return { handleDelete, handleBulkDelete, handleExportParticipants, isDeleteProcessing, isBulkDeleteProcessing };
};

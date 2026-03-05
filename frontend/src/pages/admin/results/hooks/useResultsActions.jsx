import React from "react";
import { toast } from "react-toastify";
import api from "@/api/axios";
import { useAdminActions } from "@/hooks/useAdminActions";
import { downloadBlob } from "@/utils/fileUtils";

export const useResultsActions = (fetchData, askConfirmation, checkQueueStatus) => {
    const { deleteItem } = useAdminActions(fetchData);

    const handleDelete = (id, data) => {
        const item = data.find(d => d.id === id);
        const name = item?.user?.name || "peserta";
        askConfirmation(
            async () => {
                await deleteItem("results", id);
            },
            {
                title: "Hapus Hasil Ujian?",
                message: (
                    <div className="space-y-2">
                        <p>Tindakan ini akan <strong>menghapus permanen</strong> riwayat nilai dan jawaban milik <strong>{name}</strong>.</p>
                        <p className="text-xs text-red-600 font-medium italic">*Data tidak dapat dipulihkan setelah dihapus.</p>
                    </div>
                ),
                confirmText: "Ya, Hapus Hasil",
                type: "danger",
            }
        );
    };

    const handleBulkDelete = (selectedIds, data, setSelectedIds, setIsBulkMode) => {
        if (selectedIds.length === 0) return;

        askConfirmation(
            async () => {
                const loadToast = toast.loading(`Sedang menghapus ${selectedIds.length} data hasil pengerjaan...`);
                try {
                    const userIds = data.filter(d => selectedIds.includes(d.id)).map(d => d.user_id);
                    await api.post("/admin/bulk-action", { type: "reset", target: "participants", ids: userIds });
                    toast.update(loadToast, {
                        render: `Berhasil menghapus ${selectedIds.length} data hasil ujian.`,
                        type: "success",
                        isLoading: false,
                        autoClose: 3000,
                    });
                    setSelectedIds([]);
                    setIsBulkMode(false);
                    fetchData();
                } catch (err) {
                    toast.update(loadToast, {
                        render: "Gagal memproses penghapusan massal.",
                        type: "error",
                        isLoading: false,
                        autoClose: 3000,
                    });
                }
            },
            {
                title: `Hapus ${selectedIds.length} Hasil Sekaligus?`,
                message: (
                    <p>Anda akan <strong>menghapus massal</strong> data nilai pengerjaan terpilih. Seluruh skor dan catatan ujian mereka akan <strong>hilang permanen</strong>.</p>
                ),
                confirmText: "Ya, Hapus Semua",
                type: "danger",
            }
        );
    };

    const handleExport = async () => {
        const toastId = toast.loading("Menyiapkan laporan hasil ujian...");
        try {
            const response = await api.get("/admin/exam-results/export", { responseType: "blob" });
            downloadBlob(response, "Laporan_Hasil_Ujian.xlsx");
            toast.update(toastId, { render: "Laporan berhasil diunduh.", type: "success", isLoading: false, autoClose: 3000 });
        } catch (err) {
            toast.update(toastId, { render: "Gagal mengunduh laporan hasil.", type: "error", isLoading: false, autoClose: 3000 });
        }
    };

    const handleSend = () => {
        askConfirmation(
            async () => {
                const toastId = toast.loading("Mendaftarkan antrean pengiriman email...");
                try {
                    await api.post("/admin/participants/send-results");
                    checkQueueStatus?.();
                    toast.update(toastId, {
                        render: "Proses pengiriman dimulai! Email akan dikirim secara bertahap di latar belakang.",
                        type: "success",
                        isLoading: false,
                        autoClose: 5000,
                    });
                } catch (err) {
                    toast.update(toastId, { 
                        render: err.response?.data?.message || "Gagal memulai pengiriman hasil.", 
                        type: "error", 
                        isLoading: false, 
                        autoClose: 5000 
                    });
                }
            },
            {
                title: "Kirim Hasil & Sertifikat?",
                message: (
                    <div className="space-y-2">
                        <p>Laporan hasil akan dikirimkan ke <strong>seluruh email peserta</strong> yang telah menyelesaikan ujian.</p>
                        <p className="text-xs text-zinc-500 italic">*Pastikan data nilai sudah akurat sebelum mengirim.</p>
                    </div>
                ),
                type: "info",
                confirmText: "Ya, Kirim Sekarang",
            }
        );
    };

    return { handleDelete, handleBulkDelete, handleExport, handleSend };
};

import React from "react";
import { toast } from "react-toastify";
import api from "@/api/axios";
import { useAdminActions } from "@/hooks/useAdminActions";

export const useResultsActions = (fetchData, askConfirmation, checkQueueStatus) => {
    const { deleteItem } = useAdminActions(fetchData);

    const handleDelete = (id, data) => {
        const item = data.find(d => d.id === id);
        const name = item?.user?.name || "peserta";
        askConfirmation(
            async () => {
                await deleteItem("results", id, (deletedId) => {
                    // Local update is handled by deleteItem usually or via fetchData
                });
            },
            {
                title: "Hapus Hasil Ujian?",
                message: (
                    <>
                        Tindakan ini akan <strong>menghapus permanen</strong> riwayat nilai dan jawaban milik <strong>{name}</strong>. 
                        Data ini <strong>tidak dapat dipulihkan</strong>. Peserta dapat memulai ujian baru jika akses masih dibuka.
                    </>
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
                        render: "Gagal menghapus data masal.",
                        type: "error",
                        isLoading: false,
                        autoClose: 3000,
                    });
                }
            },
            {
                title: `Hapus ${selectedIds.length} Hasil Sekaligus?`,
                message: (
                    <>
                        Anda akan <strong>menghapus massal</strong> data nilai pengerjaan terpilih. 
                        Seluruh skor dan catatan ujian mereka akan <strong>hilang permanen</strong> dari database.
                    </>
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
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement("a");
            link.href = url;
            const contentDisposition = response.headers["content-disposition"];
            let fileName = "Hasil_Ujian_Peserta.xlsx";
            if (contentDisposition) {
                const fileNameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
                if (fileNameMatch && fileNameMatch.length === 2) fileName = fileNameMatch[1];
            }
            link.setAttribute("download", fileName);
            document.body.appendChild(link);
            link.click();
            link.remove();
            toast.update(toastId, { render: "Laporan berhasil diunduh.", type: "success", isLoading: false, autoClose: 3000 });
        } catch (err) {
            console.error(err);
            toast.update(toastId, { render: "Gagal mengunduh laporan.", type: "error", isLoading: false, autoClose: 3000 });
        }
    };

    const handleSendResults = () => {
        askConfirmation(
            async () => {
                const toastId = toast.loading("Memulai proses pengiriman...");
                try {
                    await api.post("/admin/participants/send-results");
                    checkQueueStatus?.();
                    toast.update(toastId, {
                        render: <div className="text-left text-sm font-medium">Proses pengiriman dimulai!<br />Laporan dikirim di latar belakang.</div>,
                        type: "success",
                        isLoading: false,
                        autoClose: 5000,
                    });
                } catch (err) {
                    toast.update(toastId, { render: err.response?.data?.message || "Gagal mengirim hasil.", type: "error", isLoading: false, autoClose: 5000 });
                }
            },
            {
                title: "Kirim Hasil & Sertifikat?",
                message: (
                    <>
                        Laporan hasil dan sertifikat akan dikirimkan ke <strong>seluruh email peserta</strong>. 
                        Pastikan data ranking dan skor sudah <strong>final dan akurat</strong> karena email yang sudah terkirim tidak dapat ditarik kembali.
                    </>
                ),
                type: "info",
                confirmText: "Ya, Kirim Sekarang",
            }
        );
    };

    return { handleDelete, handleBulkDelete, handleExport, handleSendResults };
};

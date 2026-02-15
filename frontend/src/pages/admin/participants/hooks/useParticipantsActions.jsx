import React, { useState } from "react";
import { toast } from "react-toastify";
import { Info } from "lucide-react";
import api from "@/api/axios";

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
                        render: res.data?.message || "Penghapusan dijadwalkan. Email akan dikirim sebelum akun dihapus.",
                        type: "success",
                        isLoading: false,
                        autoClose: 4000,
                    });
                    showProcessInfo?.("Penghapusan dijadwalkan. Sistem akan mengirim email terlebih dahulu sebelum menghapus akun.");
                    fetchData();
                } catch (error) {
                    toast.update(toastId, { render: "Gagal menjadwalkan penghapusan peserta.", type: "error", isLoading: false, autoClose: 3000 });
                } finally {
                    setIsDeleteProcessing(false);
                }
            },
            {
                title: "Hapus Peserta Ini?",
                message: (
                    <>
                        Menghapus peserta <strong>{item?.name}</strong> akan melenyapkan seluruh data akun, profil, dan <strong>riwayat skor ujian</strong> mereka dari database secara permanen.
                        <br />
                        <span className="mt-3 flex items-start gap-2 rounded-lg border border-blue-100 bg-blue-50/60 px-3 py-2 text-xs text-blue-700">
                            <Info size={14} className="mt-0.5 shrink-0" />
                            <span className="leading-relaxed">Email pemberitahuan akan dikirim terlebih dahulu sebelum penghapusan dilakukan.</span>
                        </span>
                    </>
                ),
                confirmText: "Ya, Hapus & Kirim Email",
                type: "danger",
            }
        );
    };

    const handleBulkAction = async (type, selectedIds, data, setSelectedIds, setIsBulkMode) => {
        if (isBulkDeleteProcessing) return;
        if (selectedIds.length === 0) return;
        
        const isDelete = type === "delete";
        const inProgressIds = new Set(data.filter(d => selectedIds.includes(d.id) && d.latest_exam_attempt?.status === "in_progress").map(d => d.id));
        const deletableIds = selectedIds.filter(id => !inProgressIds.has(id));

        const confirmMessage = isDelete ? (
            <>
                Anda akan menghapus <strong>{selectedIds.length} peserta</strong> terpilih secara massal.<br />
                <span className="text-zinc-500 text-xs">
                    {inProgressIds.size > 0 ? `${inProgressIds.size} peserta sedang mengerjakan ujian dan akan dilewati dari penghapusan.` : "Tidak ada peserta yang sedang mengerjakan ujian."}
                </span>
            </>
        ) : (
            <>Anda akan <strong>menghapus seluruh progres pengerjaan</strong> untuk <span className="font-medium text-zinc-900">{selectedIds.length} peserta</span>. Peserta terpilih akan dipaksa <strong>mengulang ujian dari awal</strong> dan nilai sebelumnya akan hilang.</>
        );

        askConfirmation(
            async () => {
                const loadToast = toast.loading(`${isDelete ? "Menyiapkan penghapusan" : "Mereset"} ${selectedIds.length} data...`);
                try {
                    if (isDelete) {
                        if (deletableIds.length === 0) {
                            toast.update(loadToast, { render: "Semua peserta terpilih sedang mengerjakan ujian. Penghapusan dibatalkan.", type: "info", isLoading: false, autoClose: 3000 });
                            return;
                        }
                        setIsBulkDeleteProcessing(true);
                        const res = await api.post("/admin/participants/bulk-delete-with-email", { ids: deletableIds });
                        toast.update(loadToast, {
                            render: res.data?.message || `Penghapusan dijadwalkan untuk ${deletableIds.length} peserta.`,
                            type: "success",
                            isLoading: false,
                            autoClose: 4000,
                        });
                        showProcessInfo?.("Penghapusan massal dijadwalkan. Sistem akan mengirim email terlebih dahulu sebelum menghapus akun.");
                    } else {
                        await api.post("/admin/bulk-action", { type, target: "participants", ids: selectedIds });
                        toast.update(loadToast, { render: `Aksi masal berhasil! ${selectedIds.length} data telah di-${isDelete ? "hapus" : "reset"}.`, type: "success", isLoading: false, autoClose: 3000 });
                    }
                    setSelectedIds([]);
                    setIsBulkMode(false);
                    fetchData();
                } catch (err) {
                    toast.update(loadToast, { render: `Gagal memproses data`, type: "error", isLoading: false, autoClose: 3000 });
                } finally {
                    setIsBulkDeleteProcessing(false);
                }
            },
            {
                title: isDelete ? `Hapus ${selectedIds.length} Peserta?` : `Reset ${selectedIds.length} Peserta?`,
                message: confirmMessage,
                confirmText: isDelete ? "Ya, Hapus Permanen" : "Ya, Reset Progres",
                type: isDelete ? "danger" : "warning",
            }
        );
    };

    const handleExportParticipants = async () => {
        try {
            toast.info("Sedang menyiapkan data peserta...");
            const response = await api.get("/admin/participants/export", {
                responseType: "blob",
                headers: { Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
            });

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", `Data_Peserta_HECO_${new Date().toISOString().split("T")[0]}.xlsx`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
            toast.success("Data peserta berhasil diekspor.");
        } catch (err) {
            toast.error("Gagal mengekspor data peserta.");
        }
    };

    return { handleDelete, handleBulkAction, handleExportParticipants, isDeleteProcessing, isBulkDeleteProcessing };
};

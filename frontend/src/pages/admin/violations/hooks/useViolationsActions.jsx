import React from "react";
import { toast } from "react-toastify";
import api from "@/api/axios";
import { downloadBlob } from "@/utils/fileUtils";

export const useViolationsActions = (fetchData, askConfirmation, setData) => {

    const handleDelete = (id, data, viewMode) => {
        const item = data.find(d => d.id === id);
        const name = item ? item.name || "Peserta" : "Peserta";
        const isSummary = viewMode === "summary";
        const targetType = isSummary ? "proctoring-summary" : "violations";

        askConfirmation(
            async () => {
                const toastId = toast.loading(
                    isSummary ? "Sedang mereset riwayat peserta..." : "Sedang menghapus log pelanggaran..."
                );
                try {
                    const type = isSummary ? "reset" : "delete";
                    await api.post("/admin/bulk-action", {
                        type,
                        target: targetType,
                        ids: [id],
                    });

                    if (setData) {
                        setData(prev => prev.filter(i => i.id !== id));
                    }

                    toast.update(toastId, {
                        render: isSummary ? "Riwayat peserta berhasil dibersihkan." : "Log pelanggaran berhasil dihapus.",
                        type: "success",
                        isLoading: false,
                        autoClose: 3000,
                    });
                    fetchData();
                } catch (error) {
                    toast.update(toastId, {
                        render: "Gagal memproses permintaan. Periksa koneksi Anda.",
                        type: "error",
                        isLoading: false,
                        autoClose: 3000,
                    });
                }
            },
            {
                title: isSummary ? `Reset Ujian ${name}?` : "Hapus Log Pelanggaran?",
                message: isSummary ? (
                    <div className="space-y-2">
                        <p>Tindakan ini akan <strong>melenyapkan seluruh progres, skor, dan bukti kecurangan</strong> milik <strong>{name}</strong> secara permanen.</p>
                        <p className="text-xs text-red-600 font-bold italic">*Peserta wajib mengulang ujian dari nol.</p>
                    </div>
                ) : (
                    <p>Apakah Anda yakin ingin menghapus log pelanggaran ini? Bukti kecurangan akan <strong>dihapus permanen</strong> dari sistem.</p>
                ),
                confirmText: isSummary ? "Ya, Reset Sekarang" : "Ya, Hapus Log",
                type: "danger",
            }
        );
    };

    const handleBulkDelete = async (selectedIds, data, setSelectedIds, setIsBulkMode, viewMode) => {
        if (selectedIds.length === 0) return;
        const isSummary = viewMode === "summary";

        askConfirmation(
            async () => {
                const loadToast = toast.loading(
                    isSummary ? `Sedang mereset ${selectedIds.length} data peserta...` : `Sedang menghapus ${selectedIds.length} log kejadian...`
                );
                try {
                    const target = isSummary ? "proctoring-summary" : "violations";
                    const type = isSummary ? "reset" : "delete";

                    await api.post("/admin/bulk-action", {
                        type,
                        target,
                        ids: selectedIds,
                    });

                    toast.update(loadToast, {
                        render: isSummary
                            ? `Berhasil mereset ${selectedIds.length} riwayat peserta.`
                            : `Berhasil menghapus ${selectedIds.length} log pelanggaran.`,
                        type: "success",
                        isLoading: false,
                        autoClose: 3000,
                    });
                    setSelectedIds([]);
                    setIsBulkMode(false);
                    fetchData();
                } catch (err) {
                    toast.update(loadToast, {
                        render: "Gagal memproses aksi massal.",
                        type: "error",
                        isLoading: false,
                        autoClose: 3000,
                    });
                }
            },
            {
                title: isSummary ? `Reset ${selectedIds.length} Peserta?` : `Hapus ${selectedIds.length} Log Kejadian?`,
                message: isSummary ? (
                    <div className="space-y-2">
                        <p>Anda akan <strong>mereset riwayat pengerjaan</strong> untuk <span className="font-bold text-zinc-900">{selectedIds.length} peserta</span> terpilih.</p>
                        <p className="text-xs text-red-600 font-bold italic">*Seluruh progres, skor, dan bukti pelanggaran akan dihapus permanen.</p>
                    </div>
                ) : (
                    <p>Anda akan <strong>menghapus massal</strong> bukti log pelanggaran terpilih dari sistem secara permanen.</p>
                ),
                type: "danger",
                confirmText: isSummary ? "Ya, Reset Sekarang" : "Ya, Hapus Log",
            }
        );
    };

    const handleExportViolations = async () => {
        const toastId = toast.loading("Menyiapkan data pelanggaran...");
        try {
            const response = await api.get("/admin/proctoring/export", {
                responseType: "blob",
                headers: { Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
            });
            downloadBlob(response, `Laporan_Pelanggaran_HECO_by_Himakes_${new Date().toISOString().split("T")[0]}.xlsx`);
            toast.update(toastId, { render: "Laporan pelanggaran berhasil diekspor.", type: "success", isLoading: false, autoClose: 3000 });
        } catch (err) {
            toast.update(toastId, { render: "Gagal mengekspor data pelanggaran.", type: "error", isLoading: false, autoClose: 3000 });
        }
    };

    return { handleDelete, handleBulkDelete, handleExportViolations };
};

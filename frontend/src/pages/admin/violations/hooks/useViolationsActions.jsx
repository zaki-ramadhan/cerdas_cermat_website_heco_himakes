import { toast } from "react-toastify";
import api from "@/api/axios";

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

                    // Optimistic update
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
                        render: "Gagal memproses permintaan.",
                        type: "error",
                        isLoading: false,
                        autoClose: 3000,
                    });
                }
            },
            {
                title: isSummary ? `Reset Ujian ${name}?` : "Hapus Log Pelanggaran?",
                message: isSummary ? (
                    <>Tindakan ini akan <strong>melenyapkan seluruh progres, skor, dan bukti kecurangan</strong> milik <strong>{name}</strong> secara permanen. Peserta harus <strong>mengulang ujian dari awal</strong>.</>
                ) : (
                    <>Apakah Anda yakin ingin menghapus log pelanggaran ini? Bukti kecurangan akan <strong>dihapus permanen</strong> dari sistem dan tidak dapat dipulihkan.</>
                ),
                confirmText: isSummary ? "Ya, Reset Sekarang" : "Ya, Hapus Log",
                type: "danger",
            }
        );
    };

    const handleBulkAction = async (selectedIds, viewMode, setSelectedIds, setIsBulkMode) => {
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
                        render: "Gagal memproses aksi masal.",
                        type: "error",
                        isLoading: false,
                        autoClose: 3000,
                    });
                }
            },
            {
                title: isSummary ? `Reset ${selectedIds.length} Peserta?` : `Hapus ${selectedIds.length} Log Kejadian?`,
                message: isSummary ? (
                    <>Anda akan <strong>mereset riwayat pengerjaan</strong> untuk <span className="font-bold text-zinc-900">{selectedIds.length} peserta</span> terpilih. Seluruh progres, skor, dan bukti pelanggaran mereka akan <strong>dihapus permanen</strong>. Peserta wajib <strong>mengulang ujian dari nol</strong>.</>
                ) : (
                    <>Anda akan <strong>menghapus massal</strong> bukti log pelanggaran terpilih. Tindakan ini akan <strong>melenyapkan catatan kecurangan</strong> serta bukti media (foto/video) dari database secara permanen.</>
                ),
                type: "danger",
                confirmText: isSummary ? "Ya, Reset Sekarang" : "Ya, Hapus Log",
            }
        );
    };

    const handleExportViolations = async () => {
        try {
            toast.info("Sedang menyiapkan data pelanggaran...");
            const response = await api.get("/admin/proctoring/export", {
                responseType: "blob",
                headers: { Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
            });

            if (response.data.type === "application/json") {
                const text = await response.data.text();
                const errorData = JSON.parse(text);
                throw new Error(errorData.message || "Gagal mengekspor data");
            }

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", `Laporan_Pelanggaran_HECO_by_Himakes_${new Date().toISOString().split("T")[0]}.xlsx`);
            document.body.appendChild(link);
            link.click();

            setTimeout(() => {
                document.body.removeChild(link);
                window.URL.revokeObjectURL(url);
            }, 100);

            toast.success("Data pelanggaran berhasil diekspor.");
        } catch (err) {
            console.error("Export error:", err);
            toast.error(err.message || "Gagal mengekspor data pelanggaran.");
        }
    };

    return { handleDelete, handleBulkAction, handleExportViolations };
};

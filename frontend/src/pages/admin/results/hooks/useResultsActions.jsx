import { toast } from "react-toastify";
import api from "@/api/axios";
import ActionImpactNotice from "@/components/admin/ActionImpactNotice";
import { buildResultDeliveryConfirmation, startResultDeliveryBatch } from "@/utils/resultDeliveryBatch";

export const useResultsActions = (fetchData, askConfirmation, checkQueueStatus, user) => {
    const submitSendResults = (mode = "remaining") =>
        startResultDeliveryBatch({
            mode,
            onQueued: () => {
                checkQueueStatus?.();
                fetchData?.("refresh");
            },
        });

    const handleDelete = async (id, data, isTrashMode = false) => {
        const item = data.find(p => p.id === id);
        if (!item) return;

        askConfirmation(
            async () => {
                const toastId = toast.loading(isTrashMode ? "Sedang menghapus data secara permanen..." : "Sedang memindahkan hasil ke tempat sampah...");
                try {
                    await api.delete(`/admin/participants/reset/${id}${isTrashMode ? "?force=true" : ""}`);
                    toast.update(toastId, {
                        render: isTrashMode ? "Hasil ujian berhasil dihapus permanen" : "Hasil ujian berhasil dipindahkan ke tempat sampah",
                        type: "success",
                        isLoading: false,
                        autoClose: 3000
                    });
                    fetchData();
                } catch (err) {
                    toast.update(toastId, { render: err.response?.data?.message || "Gagal menghapus hasil ujian", type: "error", isLoading: false, autoClose: 3000 });
                }
            },
            {
                title: isTrashMode ? "Hapus Permanen Hasil?" : "Buang Hasil ke Sampah?",
                message: (
                    <div className="space-y-4 text-left">
                        <p className="text-zinc-600 leading-relaxed text-xs md:text-sm">
                            Hasil ujian dari peserta <strong>{item.user?.name}</strong> akan {isTrashMode ? "dihapus secara permanen" : "dipindahkan ke tempat sampah"}.
                        </p>
                        <ActionImpactNotice 
                            title="Dampak Penghapusan"
                            items={[
                                { label: "Nilai", desc: `Seluruh skor dan poin peserta ini akan ${isTrashMode ? "dimusnahkan" : "diarsipkan ke sampah"}.` },
                                { label: "Log", desc: `Rekaman kecurangan dan bukti media akan ${isTrashMode ? "ikut terhapus" : "ikut dipindahkan ke sampah"}.` },
                                { label: "Status", desc: "Peserta dapat mengerjakan ulang jika token masih valid." }
                            ]}
                        />
                    </div>
                ),
                type: "danger",
                confirmText: isTrashMode ? "Ya, Hapus Permanen" : "Ya, Pindahkan"
            }
        );
    };

    const handleBulkDelete = async (ids, data, setSelectedIds, setIsBulkMode, isTrashMode = false) => {
        askConfirmation(
            async () => {
                const toastId = toast.loading(
                    isTrashMode
                        ? `Sedang menghapus permanen ${ids.length} hasil ujian...`
                        : `Sedang memindahkan ${ids.length} hasil ujian ke tempat sampah...`
                );
                try {
                    await api.post(`/admin/bulk-action${isTrashMode ? "?force=true" : ""}`, {
                        type: 'delete',
                        target: 'results',
                        ids,
                    });
                    toast.update(toastId, {
                        render: isTrashMode
                            ? `${ids.length} hasil ujian berhasil dihapus permanen`
                            : `${ids.length} hasil ujian berhasil dipindahkan ke tempat sampah`,
                        type: "success",
                        isLoading: false,
                        autoClose: 3000
                    });
                    setSelectedIds([]);
                    setIsBulkMode(false);
                    fetchData();
                } catch (err) {
                    toast.update(toastId, { render: err.response?.data?.message || "Gagal memproses aksi masal", type: "error", isLoading: false, autoClose: 3000 });
                }
            },
            {
                title: isTrashMode ? `Hapus Permanen ${ids.length} Hasil?` : `Buang ${ids.length} Hasil ke Sampah?`,
                message: (
                    <div className="space-y-4 text-left">
                        <p className="text-zinc-600 leading-relaxed text-xs md:text-sm">
                            Anda akan {isTrashMode ? "menghapus permanen" : "memindahkan ke tempat sampah"} <strong>{ids.length} data hasil ujian</strong> terpilih secara massal.
                        </p>
                        <ActionImpactNotice 
                            title="Peringatan Aksi Masal"
                            items={[
                                { label: "Data", desc: `Seluruh nilai, jawaban, dan log terpilih akan ${isTrashMode ? "dimusnahkan" : "diarsipkan ke sampah"}.` },
                                { label: "Status", desc: isTrashMode ? "Tindakan ini permanen dan tidak dapat dibatalkan." : "Data masih bisa dipulihkan lagi dari tempat sampah." }
                            ]}
                        />
                    </div>
                ),
                type: "danger",
                confirmText: isTrashMode ? "Ya, Hapus Permanen" : "Ya, Pindahkan"
            }
        );
    };

    const handleRestore = async (id, data) => {
        const item = data.find((result) => result.id === id);
        if (!item) return;

        askConfirmation(
            async () => {
                const toastId = toast.loading("Sedang memulihkan hasil ujian...");
                try {
                    await api.post(`/admin/exam-results/restore/${id}`);
                    toast.update(toastId, { render: "Hasil ujian berhasil dipulihkan", type: "success", isLoading: false, autoClose: 3000 });
                    fetchData();
                } catch (err) {
                    toast.update(toastId, { render: err.response?.data?.message || "Gagal memulihkan hasil ujian", type: "error", isLoading: false, autoClose: 3000 });
                }
            },
            {
                title: "Pulihkan Hasil Ujian?",
                message: (
                    <div className="space-y-3 text-left">
                        <p className="text-zinc-600 text-xs md:text-sm">
                            Hasil ujian milik <strong>{item.user?.name}</strong> akan dikembalikan ke daftar aktif.
                        </p>
                        <ActionImpactNotice
                            type="success"
                            title="Informasi Pemulihan"
                            items={[
                                { label: "Nilai", desc: "Skor, penalti, dan status pengiriman hasil akan aktif kembali." },
                                { label: "Audit", desc: "Log pelanggaran dan bukti terkait ikut kembali terlihat di panel admin." },
                            ]}
                        />
                    </div>
                ),
                type: "success",
                confirmText: "Ya, Pulihkan",
            }
        );
    };

    const handleExport = async ({
        search = '',
        status = 'all',
        accessCodeId = 'all',
        violationStatus = 'all',
        sortKey = 'newest',
        sortDir = 'desc',
        simulation = false,
    } = {}) => {
        const toastId = toast.loading("Menyiapkan laporan hasil ujian...");
        try {
            const response = await api.get('/admin/exam-results/export', {
                responseType: 'blob',
                params: {
                    search,
                    status,
                    access_code_id: accessCodeId,
                    violation_status: violationStatus,
                    sort_key: sortKey,
                    sort_dir: sortDir,
                    simulation: simulation ? 'true' : 'false',
                }
            });

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            const contentDisposition = response.headers['content-disposition'];
            let fileName = 'Hasil_Ujian_HECO.xlsx';
            if (contentDisposition) {
                const fileNameMatch = contentDisposition.match(/filename="(.+)"/);
                if (fileNameMatch && fileNameMatch.length === 2) fileName = fileNameMatch[1];
            }
            link.setAttribute('download', fileName);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);

            toast.update(toastId, { render: "Laporan berhasil diunduh", type: "success", isLoading: false, autoClose: 2000 });
        } catch (err) {
            if (err.response?.status === 404) {
                const reader = new FileReader();
                reader.onload = () => {
                    const errorData = JSON.parse(reader.result);
                    toast.update(toastId, { render: errorData.message || "Data hasil ujian belum tersedia", type: "warning", isLoading: false, autoClose: 3000 });
                };
                reader.readAsText(err.response.data);
                return;
            }
            toast.update(toastId, { render: "Gagal mengunduh laporan", type: "error", isLoading: false, autoClose: 3000 });
        }
    };

    const handleSend = () => {
        askConfirmation(
            () => submitSendResults("remaining"),
            buildResultDeliveryConfirmation(user, submitSendResults)
        );
    };

    return { handleDelete, handleBulkDelete, handleExport, handleSend, handleRestore };
};

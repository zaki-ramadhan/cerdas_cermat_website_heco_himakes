import { toast } from "react-toastify";
import api from "@/api/axios";
import ActionImpactNotice from "@/components/admin/ActionImpactNotice";

const findViolationAttempt = (data, id) => data.find((item) => (item.row_id ?? item.id) === id);

export const useViolationsActions = (fetchData, askConfirmation, setData) => {
    const handleDelete = (id, data, viewMode, isTrashMode = false) => {
        const item = findViolationAttempt(data, id);
        if (!item) return;

        askConfirmation(
            async () => {
                const toastId = toast.loading(
                    isTrashMode
                        ? "Sedang menghapus data pelanggaran secara permanen..."
                        : "Sedang memindahkan data pelanggaran ke tempat sampah..."
                );

                try {
                    await api.delete(`/admin/proctoring/${id}${isTrashMode ? "?force=true" : ""}`);
                    toast.update(toastId, {
                        render: isTrashMode
                            ? "Data pelanggaran berhasil dihapus permanen"
                            : "Data pelanggaran berhasil dipindahkan ke tempat sampah",
                        type: "success",
                        isLoading: false,
                        autoClose: 3000,
                    });
                    fetchData();
                } catch (err) {
                    toast.update(toastId, {
                        render: err.response?.data?.message || "Gagal menghapus data pelanggaran",
                        type: "error",
                        isLoading: false,
                        autoClose: 3000,
                    });
                }
            },
            {
                title: isTrashMode ? "Hapus Permanen Data Pelanggaran?" : "Buang Data Pelanggaran ke Sampah?",
                message: (
                    <div className="space-y-4 text-left">
                        <p className="text-zinc-600 text-xs md:text-sm">
                            Riwayat pelanggaran milik <strong>{item.name || item.attempt?.user?.name}</strong> akan {isTrashMode ? "dihapus secara permanen" : "dipindahkan ke tempat sampah"}.
                        </p>
                        <ActionImpactNotice
                            title="Dampak Penghapusan"
                            items={[
                                { label: "Ringkasan", desc: `Data pada daftar pelanggaran dan hasil ujian akan ${isTrashMode ? "dimusnahkan" : "diarsipkan ke sampah"}.` },
                                { label: "Bukti", desc: `Foto, video, dan log kecurangan akan ${isTrashMode ? "ikut terhapus permanen" : "ikut berpindah ke sampah"}.` },
                            ]}
                        />
                    </div>
                ),
                type: "danger",
                confirmText: isTrashMode ? "Ya, Hapus Permanen" : "Ya, Pindahkan",
            }
        );
    };

    const handleRestore = (id, data) => {
        const item = findViolationAttempt(data, id);
        if (!item) return;

        askConfirmation(
            async () => {
                const toastId = toast.loading("Sedang memulihkan data pelanggaran...");
                try {
                    await api.post(`/admin/proctoring/restore/${id}`);
                    toast.update(toastId, {
                        render: "Data pelanggaran berhasil dipulihkan",
                        type: "success",
                        isLoading: false,
                        autoClose: 3000,
                    });
                    fetchData();
                } catch (err) {
                    toast.update(toastId, {
                        render: err.response?.data?.message || "Gagal memulihkan data pelanggaran",
                        type: "error",
                        isLoading: false,
                        autoClose: 3000,
                    });
                }
            },
            {
                title: "Pulihkan Data Pelanggaran?",
                message: (
                    <div className="space-y-3 text-left">
                        <p className="text-zinc-600 text-xs md:text-sm">
                            Riwayat pelanggaran milik <strong>{item.name || item.attempt?.user?.name}</strong> akan dikembalikan ke daftar aktif.
                        </p>
                        <ActionImpactNotice
                            type="success"
                            title="Informasi Pemulihan"
                            items={[
                                { label: "Audit", desc: "Ringkasan pelanggaran dan log detail akan aktif kembali." },
                                { label: "Bukti", desc: "Foto, video, dan metadata pelanggaran kembali tersedia untuk pemeriksaan admin." },
                            ]}
                        />
                    </div>
                ),
                type: "success",
                confirmText: "Ya, Pulihkan",
            }
        );
    };

    const handleBulkDelete = (ids, data, setSelectedIds, setIsBulkMode, viewMode, isTrashMode = false) => {
        const target = viewMode === "summary" ? "proctoring-summary" : "violations";

        askConfirmation(
            async () => {
                const toastId = toast.loading(
                    isTrashMode
                        ? `Sedang menghapus permanen ${ids.length} data pelanggaran...`
                        : `Sedang memindahkan ${ids.length} data pelanggaran ke tempat sampah...`
                );
                try {
                    await api.post(`/admin/bulk-action${isTrashMode ? "?force=true" : ""}`, {
                        type: "delete",
                        target,
                        ids,
                    });
                    toast.update(toastId, {
                        render: isTrashMode
                            ? `${ids.length} data pelanggaran berhasil dihapus permanen`
                            : `${ids.length} data pelanggaran berhasil dipindahkan ke tempat sampah`,
                        type: "success",
                        isLoading: false,
                        autoClose: 3000,
                    });
                    setSelectedIds([]);
                    setIsBulkMode(false);
                    fetchData();
                } catch (err) {
                    toast.update(toastId, {
                        render: err.response?.data?.message || "Gagal memproses aksi masal",
                        type: "error",
                        isLoading: false,
                        autoClose: 3000,
                    });
                }
            },
            {
                title: isTrashMode ? `Hapus Permanen ${ids.length} Data?` : `Buang ${ids.length} Data ke Sampah?`,
                message: (
                    <div className="space-y-4 text-left">
                        <p className="text-zinc-600 text-xs md:text-sm">
                            Anda akan {isTrashMode ? "menghapus permanen" : "memindahkan ke tempat sampah"} <strong>{ids.length} data pelanggaran</strong> terpilih.
                        </p>
                        <ActionImpactNotice
                            title="Peringatan Aksi Masal"
                            items={[
                                { label: "Ringkasan", desc: `Semua riwayat pelanggaran terpilih akan ${isTrashMode ? "dimusnahkan" : "diarsipkan ke sampah"}.` },
                                { label: "Bukti", desc: `Foto dan video bukti terkait akan ${isTrashMode ? "ikut terhapus permanen" : "ikut dipindahkan ke tempat sampah"}.` },
                            ]}
                        />
                    </div>
                ),
                type: "danger",
                confirmText: isTrashMode ? "Ya, Hapus Permanen" : "Ya, Pindahkan",
            }
        );
    };

    const handleExportViolations = async ({
        search = '',
        accessCodeId = 'all',
        status = 'all',
        sortKey = 'updated_at',
        sortDir = 'desc',
        viewMode = 'summary',
        simulation = false,
    } = {}) => {
        const toastId = toast.loading("Menyiapkan data pelanggaran...");
        try {
            const response = await api.get('/admin/proctoring/export', {
                responseType: 'blob',
                params: {
                    search,
                    access_code_id: accessCodeId,
                    status,
                    sort_key: sortKey,
                    sort_dir: sortDir,
                    view_mode: viewMode,
                    simulation: simulation ? 'true' : 'false',
                }
            });

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            const contentDisposition = response.headers['content-disposition'];
            let fileName = 'Log_Pelanggaran_Peserta.xlsx';
            if (contentDisposition) {
                const fileNameMatch = contentDisposition.match(/filename="(.+)"/);
                if (fileNameMatch && fileNameMatch.length === 2) fileName = fileNameMatch[1];
            }
            link.setAttribute('download', fileName);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);

            toast.update(toastId, { render: "Log berhasil diunduh", type: "success", isLoading: false, autoClose: 2000 });
        } catch (err) {
            if (err.response?.status === 404) {
                const reader = new FileReader();
                reader.onload = () => {
                    const errorData = JSON.parse(reader.result);
                    toast.update(toastId, { render: errorData.message || "Data pelanggaran tidak ditemukan", type: "warning", isLoading: false, autoClose: 3000 });
                };
                reader.readAsText(err.response.data);
                return;
            }
            toast.update(toastId, { render: "Gagal mengunduh log pelanggaran", type: "error", isLoading: false, autoClose: 3000 });
        }
    };

    return { handleDelete, handleBulkDelete, handleExportViolations, handleRestore };
};

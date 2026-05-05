import { toast } from "react-toastify";
import api from "@/api/axios";

export const useViolationsActions = (fetchData, askConfirmation, setData) => {
    const handleDelete = (id, data) => {
        const item = data.find(p => p.id === id);
        if (!item) return;

        askConfirmation(
            async () => {
                const toastId = toast.loading("Sedang menghapus data secara permanen...");
                try {
                    await api.delete(`/admin/audit-logs/${id}`);
                    toast.update(toastId, { render: "Log pelanggaran berhasil dihapus permanen", type: "success", isLoading: false, autoClose: 3000 });
                    fetchData();
                } catch (err) {
                    toast.update(toastId, { render: err.response?.data?.message || "Gagal menghapus log pelanggaran", type: "error", isLoading: false, autoClose: 3000 });
                }
            },
            {
                title: "Hapus Log?",
                message: <>Log pelanggaran untuk <strong>"{item.attempt.user.name}"</strong> akan dihapus permanen.</>,
                type: "danger",
                confirmText: "Hapus"
            }
        );
    };

    const handleBulkDelete = (ids, data, setSelectedIds, setIsBulkMode) => {
        askConfirmation(
            async () => {
                const toastId = toast.loading(`Sedang menghapus ${ids.length} data secara permanen...`);
                try {
                    await api.post('/admin/bulk-action', {
                        action: 'delete_permanently',
                        ids: ids,
                        type: 'violations'
                    });
                    toast.update(toastId, { render: `${ids.length} data berhasil dihapus permanen`, type: "success", isLoading: false, autoClose: 3000 });
                    setSelectedIds([]);
                    setIsBulkMode(false);
                    fetchData();
                } catch (err) {
                    toast.update(toastId, { render: err.response?.data?.message || "Gagal memproses aksi masal", type: "error", isLoading: false, autoClose: 3000 });
                }
            },
            {
                title: `Hapus ${ids.length} Log?`,
                message: <>Seluruh <strong>{ids.length} log pelanggaran</strong> terpilih akan dihapus permanen.</>,
                type: "danger",
                confirmText: "Hapus Semua"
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

    return { handleDelete, handleBulkDelete, handleExportViolations };
};

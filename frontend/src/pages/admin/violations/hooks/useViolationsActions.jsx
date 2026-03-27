import { toast } from "react-toastify";
import api from "@/api/axios";

export const useViolationsActions = (fetchData, askConfirmation, setData) => {
    const handleDelete = async (id, data) => {
        const item = data.find(p => p.id === id);
        if (!item) return;

        const isConfirmed = await askConfirmation({
            title: "Hapus Log?",
            message: `Log pelanggaran untuk "${item.attempt.user.name}" akan dihapus permanen.`,
            type: "danger",
            confirmText: "Hapus"
        });

        if (isConfirmed) {
            const toastId = toast.loading("Menghapus log...");
            try {
                await api.delete(`/admin/audit-logs/${id}`);
                toast.update(toastId, { render: "Berhasil dihapus", type: "success", isLoading: false, autoClose: 2000 });
                fetchData();
            } catch (err) {
                toast.update(toastId, { render: err.response?.data?.message || "Gagal menghapus log", type: "error", isLoading: false, autoClose: 3000 });
            }
        }
    };

    const handleBulkDelete = async (ids, data, setSelectedIds, setIsBulkMode) => {
        const isConfirmed = await askConfirmation({
            title: `Hapus ${ids.length} Log?`,
            message: "Seluruh log pelanggaran terpilih akan dihapus permanen.",
            type: "danger",
            confirmText: "Hapus Semua"
        });

        if (isConfirmed) {
            const toastId = toast.loading("Menghapus terpilih...");
            try {
                await api.post('/admin/bulk-action', {
                    action: 'delete_permanently',
                    ids: ids,
                    type: 'violations'
                });
                toast.update(toastId, { render: "Berhasil dihapus", type: "success", isLoading: false, autoClose: 2000 });
                setSelectedIds([]);
                setIsBulkMode(false);
                fetchData();
            } catch (err) {
                toast.update(toastId, { render: err.response?.data?.message || "Gagal menghapus masal", type: "error", isLoading: false, autoClose: 3000 });
            }
        }
    };

    const handleExportViolations = async () => {
        const toastId = toast.loading("Menyiapkan data pelanggaran...");
        try {
            const urlParams = new URLSearchParams(window.location.search);
            const response = await api.get('/admin/proctoring/export', {
                responseType: 'blob',
                params: {
                    search: urlParams.get('search') || ''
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

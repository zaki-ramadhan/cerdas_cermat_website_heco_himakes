import { toast } from "react-toastify";
import api from "@/api/axios";

export const useResultsActions = (fetchData, askConfirmation, checkQueueStatus) => {
    const handleDelete = async (id, data) => {
        const item = data.find(p => p.id === id);
        if (!item) return;

        const isConfirmed = await askConfirmation({
            title: "Hapus Hasil?",
            message: `Hasil ujian "${item.user.name}" akan dihapus permanen.`,
            type: "danger",
            confirmText: "Hapus"
        });

        if (isConfirmed) {
            const toastId = toast.loading("Menghapus hasil...");
            try {
                await api.delete(`/admin/participants/reset/${id}?force=true`);
                toast.update(toastId, { render: "Berhasil dihapus", type: "success", isLoading: false, autoClose: 2000 });
                fetchData();
            } catch (err) {
                toast.update(toastId, { render: err.response?.data?.message || "Gagal menghapus hasil", type: "error", isLoading: false, autoClose: 3000 });
            }
        }
    };

    const handleBulkDelete = async (ids, data, setSelectedIds, setIsBulkMode) => {
        const isConfirmed = await askConfirmation({
            title: `Hapus ${ids.length} Hasil?`,
            message: "Seluruh hasil ujian terpilih akan dihapus permanen.",
            type: "danger",
            confirmText: "Hapus Semua"
        });

        if (isConfirmed) {
            const toastId = toast.loading("Menghapus terpilih...");
            try {
                await api.post('/admin/bulk-action', {
                    action: 'delete_permanently',
                    ids: ids,
                    type: 'results'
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

    const handleExport = async () => {
        const toastId = toast.loading("Menyiapkan laporan hasil ujian...");
        try {
            const urlParams = new URLSearchParams(window.location.search);
            const response = await api.get('/admin/exam-results/export', { 
                responseType: 'blob',
                params: {
                    search: urlParams.get('search') || '',
                    trash: urlParams.get('trash') || 'false'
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

    const handleSend = async () => {
        const isConfirmed = await askConfirmation({
            title: "Kirim Semua Hasil?",
            message: "Sistem akan mengirimkan hasil ujian ke email seluruh peserta yang sudah selesai. Proses ini berjalan di latar belakang.",
            type: "info",
            confirmText: "Kirim Sekarang"
        });

        if (isConfirmed) {
            try {
                await api.post('/admin/participants/send-results');
                toast.success("Antrean pengiriman hasil dimulai.");
                if (checkQueueStatus) checkQueueStatus();
            } catch (err) {
                toast.error(err.response?.data?.message || "Gagal memulai pengiriman");
            }
        }
    };

    return { handleDelete, handleBulkDelete, handleExport, handleSend };
};

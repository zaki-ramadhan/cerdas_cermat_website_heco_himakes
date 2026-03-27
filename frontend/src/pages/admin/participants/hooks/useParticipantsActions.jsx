import { toast } from "react-toastify";
import api from "@/api/axios";

export const useParticipantsActions = (fetchData, askConfirmation) => {
    const handleDelete = async (id, data, isTrashMode = false) => {
        const item = data.find(p => p.id === id);
        if (!item) return;

        const isConfirmed = await askConfirmation({
            title: isTrashMode ? "Hapus Permanen?" : "Hapus Peserta?",
            message: isTrashMode
                ? `Peserta "${item.name}" akan dihapus permanen dan tidak bisa dikembalikan.`
                : `Peserta "${item.name}" akan dipindahkan ke tempat sampah.`,
            type: "danger",
            confirmText: isTrashMode ? "Hapus Permanen" : "Hapus ke Sampah"
        });

        if (isConfirmed) {
            const toastId = toast.loading(isTrashMode ? "Menghapus permanen..." : "Memindahkan ke sampah...");
            try {
                const url = isTrashMode ? `/admin/participants/${id}?force=true` : `/admin/participants/${id}`;
                await api.delete(url);
                toast.update(toastId, { render: "Berhasil dihapus", type: "success", isLoading: false, autoClose: 2000 });
                fetchData();
            } catch (err) {
                toast.update(toastId, { render: err.response?.data?.message || "Gagal menghapus peserta", type: "error", isLoading: false, autoClose: 3000 });
            }
        }
    };

    const handleRestore = async (id) => {
        const toastId = toast.loading("Memulihkan peserta...");
        try {
            await api.post(`/admin/participants/restore/${id}`);
            toast.update(toastId, { render: "Peserta berhasil dipulihkan", type: "success", isLoading: false, autoClose: 2000 });
            fetchData();
        } catch (err) {
            toast.update(toastId, { render: err.response?.data?.message || "Gagal memulihkan peserta", type: "error", isLoading: false, autoClose: 3000 });
        }
    };

    const handleExportParticipants = async () => {
        const toastId = toast.loading("Menyiapkan data peserta...");
        try {
            const response = await api.get('/admin/participants/export', {
                responseType: 'blob',
                params: {
                    search: new URLSearchParams(window.location.search).get('search') || '',
                    status: new URLSearchParams(window.location.search).get('status') || 'all'
                }
            });

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            const contentDisposition = response.headers['content-disposition'];
            let fileName = 'Daftar_Peserta_HECO.xlsx';
            if (contentDisposition) {
                const fileNameMatch = contentDisposition.match(/filename="(.+)"/);
                if (fileNameMatch && fileNameMatch.length === 2) fileName = fileNameMatch[1];
            }
            link.setAttribute('download', fileName);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);

            toast.update(toastId, { render: "Data berhasil diekspor", type: "success", isLoading: false, autoClose: 2000 });
        } catch (err) {
            let message = "Gagal mengekspor data";
            if (err.response?.status === 404) {
                const reader = new FileReader();
                reader.onload = () => {
                    const errorData = JSON.parse(reader.result);
                    toast.update(toastId, { render: errorData.message || "Data kosong, tidak ada yang bisa diekspor", type: "warning", isLoading: false, autoClose: 3000 });
                };
                reader.readAsText(err.response.data);
                return;
            }
            toast.update(toastId, { render: message, type: "error", isLoading: false, autoClose: 3000 });
        }
    };

    return { handleDelete, handleExportParticipants, handleRestore };
};

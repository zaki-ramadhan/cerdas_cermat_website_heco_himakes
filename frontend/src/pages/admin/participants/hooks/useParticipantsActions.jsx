import { toast } from "react-toastify";
import api from "@/api/axios";
import ActionImpactNotice from "@/components/admin/ActionImpactNotice";

export const useParticipantsActions = (fetchData, askConfirmation) => {
    const handleDelete = (id, data, isTrashMode = false) => {
        const item = data.find(p => p.id === id);
        if (!item) return;

        askConfirmation(
            async () => {
                const toastId = toast.loading(isTrashMode ? "Sedang menghapus data secara permanen..." : "Sedang memindahkan ke sampah...");
                try {
                    const url = isTrashMode ? `/admin/participants/${id}?force=true` : `/admin/participants/${id}`;
                    await api.delete(url);
                    toast.update(toastId, { 
                        render: isTrashMode ? "Peserta berhasil dihapus permanen" : "Peserta berhasil dipindahkan ke sampah", 
                        type: "success", 
                        isLoading: false, 
                        autoClose: 3000 
                    });
                    fetchData();
                } catch (err) {
                    toast.update(toastId, { render: err.response?.data?.message || "Gagal menghapus peserta", type: "error", isLoading: false, autoClose: 3000 });
                }
            },
            {
                title: isTrashMode ? "Hapus Permanen?" : "Hapus Peserta?",
                message: (
                    <div className="space-y-4">
                        <div className="text-zinc-600 leading-relaxed text-left text-xs md:text-sm">
                            {isTrashMode 
                                ? <>Peserta <strong>{item.name}</strong> akan dihapus secara permanen dari sistem.</>
                                : <>Peserta <strong>{item.name}</strong> akan dipindahkan ke tempat sampah sementara.</>
                            }
                        </div>
                        
                        <ActionImpactNotice 
                            title="Dampak Terhadap Data Lain"
                            items={[
                                { label: "Riwayat", desc: `Semua percobaan ujian akan ${isTrashMode ? 'dimusnahkan' : 'ikut dibuang'}.` },
                                { label: "Jawaban", desc: `Seluruh jawaban soal akan otomatis ${isTrashMode ? 'terhapus' : 'ikut ke sampah'}.` },
                                { label: "Log", desc: `Log kecurangan dan bukti media akan ${isTrashMode ? 'dihapus permanen' : 'dipindahkan'}.` },
                                { label: "Kode", desc: "Kode akses terkait akan dilepaskan (unassigned)." }
                            ]}
                        />

                        {isTrashMode && (
                            <p className="text-[11px] text-red-600 font-bold italic underline">
                                * Tindakan ini tidak dapat dibatalkan setelah diproses.
                            </p>
                        )}
                    </div>
                ),
                type: "danger",
                confirmText: isTrashMode ? "Ya, Hapus Permanen" : "Ya, Buang ke Sampah"
            }
        );
    };

    const handleRestore = async (id, data) => {
        const item = data.find(p => p.id === id);
        if (!item) return;

        askConfirmation(
            async () => {
                const toastId = toast.loading("Sedang memulihkan data...");
                try {
                    await api.post(`/admin/participants/restore/${id}`);
                    toast.update(toastId, { render: "Peserta berhasil dipulihkan", type: "success", isLoading: false, autoClose: 3000 });
                    fetchData();
                } catch (err) {
                    toast.update(toastId, { render: err.response?.data?.message || "Gagal memulihkan peserta", type: "error", isLoading: false, autoClose: 3000 });
                }
            },
            {
                title: "Pulihkan Peserta?",
                message: (
                    <div className="space-y-3 text-left">
                        <p className="text-zinc-600 text-left text-xs md:text-sm">Peserta <strong>{item.name}</strong> dan seluruh data ujian terkaitnya akan dikembalikan ke daftar aktif.</p>
                        <ActionImpactNotice 
                            type="success"
                            title="Informasi Pemulihan"
                            items={[
                                { label: "Akses", desc: "Peserta dapat kembali mengakses dashboard ujian." },
                                { label: "Riwayat", desc: "Data nilai dan log kecurangan kembali tersedia normal." }
                            ]}
                        />
                    </div>
                ),
                type: "success",
                confirmText: "Ya, Pulihkan Data",
                footerNote: "Pastikan akun dan riwayat ujian peserta ini memang perlu diaktifkan kembali sebelum melanjutkan.",
            }
        );
    };

    const handleExportParticipants = async ({
        search = '',
        status = 'all',
        sortKey = 'newest',
        sortDir = 'desc',
        isTrashMode = false,
    } = {}) => {
        if (isTrashMode) {
            toast.warning("Ekspor tidak tersedia untuk data arsip/terhapus.");
            return;
        }
        const toastId = toast.loading("Menyiapkan data peserta...");
        try {
            const response = await api.get('/admin/participants/export', {
                responseType: 'blob',
                params: {
                    search,
                    status,
                    sort_key: sortKey,
                    sort_dir: sortDir,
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

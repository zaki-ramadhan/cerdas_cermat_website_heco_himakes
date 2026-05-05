import { toast } from "react-toastify";
import api from "@/api/axios";
import ActionImpactNotice from "@/components/admin/ActionImpactNotice";

export const useResultsActions = (fetchData, askConfirmation, checkQueueStatus) => {
    const handleDelete = async (id, data) => {
        const item = data.find(p => p.id === id);
        if (!item) return;

        askConfirmation(
            async () => {
                const toastId = toast.loading("Sedang menghapus data secara permanen...");
                try {
                    await api.delete(`/admin/participants/reset/${id}?force=true`);
                    toast.update(toastId, { render: "Hasil ujian berhasil dihapus permanen", type: "success", isLoading: false, autoClose: 3000 });
                    fetchData();
                } catch (err) {
                    toast.update(toastId, { render: err.response?.data?.message || "Gagal menghapus hasil ujian", type: "error", isLoading: false, autoClose: 3000 });
                }
            },
            {
                title: "Hapus Hasil?",
                message: (
                    <div className="space-y-4 text-left">
                        <p className="text-zinc-600 leading-relaxed text-xs md:text-sm">Hasil ujian dari peserta <strong>{item.user?.name}</strong> akan dihapus secara permanen.</p>
                        <ActionImpactNotice 
                            title="Dampak Penghapusan"
                            items={[
                                { label: "Nilai", desc: "Seluruh skor dan poin peserta ini akan dimusnahkan." },
                                { label: "Log", desc: "Rekaman kecurangan dan bukti media akan ikut terhapus." },
                                { label: "Status", desc: "Peserta dapat mengerjakan ulang jika token masih valid." }
                            ]}
                        />
                    </div>
                ),
                type: "danger",
                confirmText: "Ya, Hapus Permanen"
            }
        );
    };

    const handleBulkDelete = async (ids, data, setSelectedIds, setIsBulkMode) => {
        askConfirmation(
            async () => {
                const toastId = toast.loading(`Sedang menghapus ${ids.length} data secara permanen...`);
                try {
                    await api.post('/admin/bulk-action', {
                        action: 'delete_permanently',
                        ids: ids,
                        type: 'results'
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
                title: `Hapus ${ids.length} Hasil?`,
                message: (
                    <div className="space-y-4 text-left">
                        <p className="text-zinc-600 leading-relaxed text-xs md:text-sm">Anda akan menghapus <strong>{ids.length} data hasil ujian</strong> terpilih secara massal.</p>
                        <ActionImpactNotice 
                            title="Peringatan Aksi Masal"
                            items={[
                                { label: "Data", desc: "Seluruh Nilai, Jawaban, dan Log terpilih akan dimusnahkan." },
                                { label: "Status", desc: "Tindakan ini permanen dan tidak dapat dibatalkan." }
                            ]}
                        />
                    </div>
                ),
                type: "danger",
                confirmText: "Ya, Hapus Semua"
            }
        );
    };

    const handleExport = async ({
        search = '',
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
            async () => {
                try {
                    await api.post('/admin/participants/send-results');
                    toast.success("Antrean pengiriman hasil dimulai.");
                    if (checkQueueStatus) checkQueueStatus();
                } catch (err) {
                    toast.error(err.response?.data?.message || "Gagal memulai pengiriman");
                }
            },
            {
                title: "Kirim Semua Hasil?",
                message: (
                    <div className="space-y-3 text-left">
                        <p className="text-zinc-600 text-xs md:text-sm">Sistem akan mengirimkan hasil ujian ke email peserta yang status pengirimannya masih tertunda atau perlu dikirim ulang.</p>
                        <ActionImpactNotice 
                            type="info"
                            title="Informasi Pengiriman"
                            items={[
                                { label: "Antrean", desc: "Proses berjalan otomatis di latar belakang." },
                                { label: "Seleksi", desc: "Peserta yang hasilnya sudah terkirim tidak akan dikirim ulang oleh batch ini." },
                                { label: "Notifikasi", desc: "Status pengiriman dapat dipantau di pusat tugas." }
                            ]}
                        />
                    </div>
                ),
                type: "info",
                confirmText: "Ya, Kirim Sekarang"
            }
        );
    };

    return { handleDelete, handleBulkDelete, handleExport, handleSend };
};

import React, { useState, useCallback } from "react";
import { toast } from "react-toastify";
import api from "@/api/axios";
import ActionImpactNotice from "@/components/admin/ActionImpactNotice";

export const useQuestionsActions = (fetchData, askConfirmation) => {
    const [isProcessing, setIsProcessing] = useState(false);

    const handleFormSubmit = async (e, formData, editMode, selectedItem, setFormErrors, setIsModalOpen) => {
        if (e) e.preventDefault();
        setFormErrors({});
        setIsProcessing(true);

        const toastId = toast.loading(editMode ? "Memperbarui pertanyaan..." : "Menyimpan pertanyaan...");
        try {
            if (editMode) {
                await api.put(`/admin/questions/${selectedItem.id}`, formData);
                toast.update(toastId, { render: "Pertanyaan berhasil diperbarui", type: "success", isLoading: false, autoClose: 3000 });
            } else {
                await api.post("/admin/questions", formData);
                toast.update(toastId, { render: "Pertanyaan berhasil ditambahkan", type: "success", isLoading: false, autoClose: 3000 });
            }
            fetchData();
            setIsModalOpen(false);
        } catch (error) {
            if (error.response?.data?.errors) {
                setFormErrors(error.response.data.errors);
                toast.dismiss(toastId);
            } else {
                toast.update(toastId, {
                    render: error.response?.data?.message || "Gagal menyimpan pertanyaan",
                    type: "error",
                    isLoading: false,
                    autoClose: 3000
                });
            }
        } finally {
            setIsProcessing(false);
        }
    };

    const handleDelete = useCallback((id, data, isTrashMode = false) => {
        const item = data?.find(q => q.id === id);
        const isPermanent = isTrashMode;
        if (!item) return;

        askConfirmation(
            async () => {
                const toastId = toast.loading(isPermanent ? "Sedang menghapus data secara permanen..." : "Sedang memindahkan ke sampah...");
                try {
                    const url = `/admin/questions/${id}${isPermanent ? '?force=true' : ''}`;
                    await api.delete(url);
                    toast.update(toastId, {
                        render: isPermanent ? "Pertanyaan berhasil dihapus permanen" : "Pertanyaan berhasil dipindahkan ke sampah",
                        type: "success",
                        isLoading: false,
                        autoClose: 3000
                    });
                    fetchData();
                } catch (err) {
                    toast.update(toastId, { render: err.response?.data?.message || "Gagal menghapus data", type: "error", isLoading: false, autoClose: 3000 });
                }
            },
            {
                title: isPermanent ? "Hapus Permanen?" : "Hapus Pertanyaan?",
                message: (
                    <div className="space-y-4">
                        <div className="text-zinc-600 leading-relaxed text-left text-xs md:text-sm">
                            {isPermanent 
                                ? <>Pertanyaan ini akan dihapus secara permanen dari bank soal.</>
                                : <>Pertanyaan akan dipindahkan ke tempat sampah sementara.</>
                            }
                        </div>
                        
                        <ActionImpactNotice 
                            title="Dampak Terhadap Data Lain"
                            items={[
                                { label: "Riwayat", desc: `Jawaban peserta pada soal ini akan ${isPermanent ? 'hilang' : 'ikut disembunyikan'}.` },
                                { label: "Statistik", desc: "Laporan performa kategori mungkin akan mengalami sedikit perubahan nilai." }
                            ]}
                        />

                        {isPermanent && (
                            <p className="text-[11px] text-red-600 font-bold italic underline">
                                * Tindakan ini tidak dapat dibatalkan setelah diproses.
                            </p>
                        )}
                    </div>
                ),
                confirmText: isPermanent ? "Ya, Hapus Selamanya" : "Ya, Hapus",
                type: "danger",
            }
        );
    }, [askConfirmation, fetchData]);

    const handleRestore = useCallback((id) => {
        askConfirmation(
            async () => {
                const toastId = toast.loading("Sedang memulihkan data...");
                try {
                    await api.post(`/admin/questions/restore/${id}`);
                    toast.update(toastId, { render: "Pertanyaan berhasil dipulihkan", type: "success", isLoading: false, autoClose: 3000 });
                    fetchData();
                } catch (err) {
                    toast.update(toastId, { render: "Gagal memulihkan data", type: "error", isLoading: false, autoClose: 3000 });
                }
            },
            {
                title: "Pulihkan Pertanyaan?",
                message: (
                    <div className="space-y-3 text-left">
                        <p className="text-zinc-600 text-xs md:text-sm">
                            Soal ini akan dikembalikan ke daftar bank soal aktif dan bisa digunakan lagi jika masuk kriteria paket ujian.
                        </p>
                        <ActionImpactNotice 
                            type="success"
                            title="Informasi Pemulihan"
                            items={[
                                { label: "Data", desc: "Soal dapat kembali muncul dalam paket ujian jika terpilih." },
                                { label: "Riwayat", desc: "Jawaban peserta terkait soal ini akan muncul kembali di laporan." }
                            ]}
                        />
                    </div>
                ),
                confirmText: "Ya, Pulihkan",
                type: "success",
                footerNote: "Tinjau kembali isi dan kategori soal setelah dipulihkan untuk memastikan masih layak digunakan.",
            }
        );
    }, [askConfirmation, fetchData]);

    return {
        handleFormSubmit, handleDelete, handleRestore,
        isProcessing
    };
};

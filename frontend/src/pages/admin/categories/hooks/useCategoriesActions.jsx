import React, { useState } from "react";
import { toast } from "react-toastify";
import api from "@/api/axios";
import { useAdminActions } from "@/hooks/useAdminActions";
import ActionImpactNotice from "@/components/admin/ActionImpactNotice";

export const useCategoriesActions = (fetchData, askConfirmation) => {
    const { createOrUpdate } = useAdminActions(fetchData);

    const handleFormSubmit = async (e, formData, editMode, selectedItem, setFormErrors, setIsModalOpen) => {
        if (e) e.preventDefault();
        setFormErrors({});

        const result = await createOrUpdate("categories", editMode, selectedItem?.id, formData);

        if (result && result.success) {
            setIsModalOpen(false);
        } else if (result && result.errors) {
            setFormErrors(result.errors);
        }
    };

    const handleDelete = (id, data, isTrashMode = false) => {
        const item = data.find(c => c.id === id);
        if (!item) return;

        askConfirmation(
            async () => {
                const toastId = toast.loading(isTrashMode ? "Sedang menghapus data secara permanen..." : "Sedang memindahkan ke sampah...");
                try {
                    const url = `/admin/categories/${id}${isTrashMode ? '?force=true' : ''}`;
                    await api.delete(url);
                    toast.update(toastId, { 
                        render: isTrashMode ? "Kategori berhasil dihapus permanen" : "Kategori berhasil dipindahkan ke sampah", 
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
                title: isTrashMode ? "Hapus Permanen?" : "Hapus Kategori?",
                message: (
                    <div className="space-y-4">
                        <div className="text-zinc-600 leading-relaxed text-left text-xs md:text-sm">
                            {isTrashMode 
                                ? <>Kategori <strong>{item.name}</strong> akan dihapus secara permanen dari database.</>
                                : <>Kategori <strong>{item.name}</strong> akan dipindahkan ke tempat sampah sementara.</>
                            }
                        </div>
                        
                        <ActionImpactNotice 
                            title="Dampak Terhadap Data Lain"
                            items={[
                                { label: "Pertanyaan", desc: `Seluruh pertanyaan di bawah kategori ini akan ${isTrashMode ? 'ikut dihapus permanen' : 'ikut dipindahkan ke sampah'}.` },
                                { label: "Laporan", desc: "Hasil ujian terkait mungkin tidak dapat menampilkan rincian kategori secara utuh." }
                            ]}
                        />

                        {isTrashMode && (
                            <p className="text-[11px] text-red-600 font-bold italic underline">
                                * Tindakan ini tidak dapat dibatalkan setelah diproses.
                            </p>
                        )}
                    </div>
                ),
                confirmText: isTrashMode ? "Ya, Hapus Selamanya" : "Ya, Hapus",
                type: "danger",
            }
        );
    };

    const handleRestore = (id) => {
        askConfirmation(
            async () => {
                const toastId = toast.loading("Memulihkan data...");
                try {
                    await api.post(`/admin/categories/restore/${id}`);
                    toast.update(toastId, { render: "Kategori berhasil dipulihkan.", type: "success", isLoading: false, autoClose: 3000 });
                    fetchData();
                } catch (err) {
                    toast.update(toastId, { render: "Gagal memulihkan data", type: "error", isLoading: false, autoClose: 3000 });
                }
            },
            {
                title: "PULIHKAN DATA?",
                message: "Kategori ini akan dikembalikan ke daftar aktif.",
                confirmText: "Ya, Pulihkan",
                type: "success",
            }
        );
    };

    return {
        handleFormSubmit, handleDelete, handleRestore
    };
};
import React, { useState } from "react";
import { toast } from "react-toastify";
import api from "@/api/axios";
import { useAdminActions } from "@/hooks/useAdminActions";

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
        const title = isTrashMode ? "HAPUS PERMANEN?" : "HAPUS KATEGORI INI?";
        const message = isTrashMode
            ? <>Kategori <strong>{item?.name}</strong> akan dihapus selamanya dari database. Tindakan ini <strong>tidak dapat dibatalkan</strong>.</>
            : <>Menghapus kategori <strong>{item?.name}</strong> akan menyebabkan <strong>seluruh pertanyaan</strong> di dalamnya <strong>ikut terhapus permanen</strong> dari bank soal.</>;

        askConfirmation(
            async () => {
                const toastId = toast.loading(isTrashMode ? "Menghapus permanen..." : "Memindahkan ke tempat sampah...");
                try {
                    const url = `/admin/categories/${id}${isTrashMode ? '?force=true' : ''}`;
                    await api.delete(url);
                    toast.update(toastId, { render: isTrashMode ? "Data dihapus permanen." : "Berhasil dipindahkan ke tempat sampah.", type: "success", isLoading: false, autoClose: 3000 });
                    fetchData();
                } catch (err) {
                    toast.update(toastId, { render: err.response?.data?.message || "Gagal menghapus data", type: "error", isLoading: false, autoClose: 3000 });
                }
            },
            {
                title,
                message,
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

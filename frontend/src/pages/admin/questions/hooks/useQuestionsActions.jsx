import React, { useState, useCallback } from "react";
import { toast } from "react-toastify";
import api from "@/api/axios";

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

        askConfirmation(
            async () => {
                const toastId = toast.loading(isPermanent ? "Menghapus permanen..." : "Memindahkan ke sampah...");
                try {
                    const url = `/admin/questions/${id}${isPermanent ? '?force=true' : ''}`;
                    await api.delete(url);
                    toast.update(toastId, {
                        render: isPermanent ? "Pertanyaan dihapus selamanya." : "Berhasil dipindahkan ke tempat sampah.",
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
                title: isPermanent ? "HAPUS PERMANEN?" : "Hapus Pertanyaan?",
                message: isPermanent
                    ? <>Pertanyaan ini akan dihapus selamanya dari database. Tindakan ini <strong>tidak dapat dibatalkan</strong>.</>
                    : <>Pertanyaan akan dipindahkan ke tempat sampah dan dapat dipulihkan nanti.</>,
                confirmText: isPermanent ? "Ya, Hapus Selamanya" : "Ya, Hapus",
                type: "danger",
            }
        );
    }, [askConfirmation, fetchData]);

    const handleRestore = useCallback((id) => {
        askConfirmation(
            async () => {
                const toastId = toast.loading("Memulihkan pertanyaan...");
                try {
                    await api.post(`/admin/questions/restore/${id}`);
                    toast.update(toastId, { render: "Pertanyaan berhasil dipulihkan.", type: "success", isLoading: false, autoClose: 3000 });
                    fetchData();
                } catch (err) {
                    toast.update(toastId, { render: "Gagal memulihkan data", type: "error", isLoading: false, autoClose: 3000 });
                }
            },
            {
                title: "PULIHKAN PERTANYAAN?",
                message: "Soal ini akan dikembalikan ke daftar bank soal aktif.",
                confirmText: "YA, PULIHKAN",
                type: "success",
            }
        );
    }, [askConfirmation, fetchData]);

    return {
        handleFormSubmit, handleDelete, handleRestore,
        isProcessing
    };
};

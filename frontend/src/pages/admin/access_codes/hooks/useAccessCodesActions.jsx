import React, { useState } from "react";
import { toast } from "react-toastify";
import api from "@/api/axios";

export const useAccessCodesActions = (fetchData, askConfirmation) => {
    const handleSave = async (formData, editMode) => {
        const toastId = toast.loading(editMode ? "Memperbarui kode akses..." : "Menyimpan kode akses...");
        try {
            if (editMode) {
                await api.put(`/admin/access-codes/${formData.id}`, formData);
                toast.update(toastId, { render: "Kode akses berhasil diperbarui", type: "success", isLoading: false, autoClose: 3000 });
            } else {
                await api.post("/admin/access-codes", formData);
                toast.update(toastId, { render: "Kode akses berhasil ditambahkan", type: "success", isLoading: false, autoClose: 3000 });
            }
            fetchData();
            return true;
        } catch (error) {
            toast.update(toastId, {
                render: error.response?.data?.message || "Gagal menyimpan kode akses",
                type: "error",
                isLoading: false,
                autoClose: 3000
            });
            return false;
        }
    };

    const handleDelete = (id, data, isTrashMode = false) => {
        const item = data.find(c => c.id === id);
        const isPermanent = isTrashMode;

        askConfirmation(
            async () => {
                const toastId = toast.loading(isPermanent ? "Menghapus permanen..." : "Memindahkan ke sampah...");
                try {
                    const url = `/admin/access-codes/${id}${isPermanent ? '?force=true' : ''}`;
                    await api.delete(url);
                    toast.update(toastId, {
                        render: isPermanent ? "Kode akses dihapus selamanya." : "Berhasil dipindahkan ke tempat sampah.",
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
                title: isPermanent ? "HAPUS PERMANEN?" : "Hapus Kode Akses?",
                message: isPermanent
                    ? <>Kode akses <strong>{item?.code}</strong> akan dihapus selamanya dari database. Tindakan ini <strong>tidak dapat dibatalkan</strong>.</>
                    : <>Kode akses akan dipindahkan ke tempat sampah dan dapat dipulihkan nanti.</>,
                confirmText: isPermanent ? "Ya, Hapus Selamanya" : "Ya, Hapus",
                type: "danger",
            }
        );
    };

    const handleToggleActive = async (id) => {
        try {
            await api.patch(`/admin/access-codes/toggle/${id}`);
            fetchData();
        } catch (err) {
            toast.error("Gagal mengubah status kode akses");
        }
    };

    const handleSend = async (item) => {
        askConfirmation(
            async () => {
                const toastId = toast.loading("Mengirim kode akses ke seluruh peserta...");
                try {
                    await api.post("/admin/access-codes/send", { code_id: item.id });
                    toast.update(toastId, { render: "Kode akses berhasil dikirim ke antrean email.", type: "success", isLoading: false, autoClose: 3000 });
                } catch (err) {
                    toast.update(toastId, { render: "Gagal mengirim kode akses.", type: "error", isLoading: false, autoClose: 3000 });
                }
            },
            {
                title: "Kirim Kode Akses?",
                message: `Kode "${item.code}" akan dikirimkan kepada semua peserta yang belum mendapatkan kode akses aktif.`,
                confirmText: "Ya, Kirim Sekarang",
                type: "warning",
            }
        );
    };

    const handleRestore = async (id) => {
        const toastId = toast.loading("Memulihkan kode akses...");
        try {
            await api.post(`/admin/access-codes/restore/${id}`);
            toast.update(toastId, { render: "Kode akses berhasil dipulihkan.", type: "success", isLoading: false, autoClose: 3000 });
            fetchData();
        } catch (error) {
            toast.update(toastId, {
                render: error.response?.data?.message || "Gagal memulihkan kode akses.",
                type: "error",
                isLoading: false,
                autoClose: 3000
            });
        }
    };

    return {
        handleSave, handleDelete, handleToggleActive, handleSend, handleRestore
    };
};

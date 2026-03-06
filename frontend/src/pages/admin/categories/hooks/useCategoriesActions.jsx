import React, { useState } from "react";
import { toast } from "react-toastify";
import api from "@/api/axios";

export const useCategoriesActions = (fetchData, askConfirmation, deleteItem) => {
    const [selectedIds, setSelectedIds] = useState([]);
    const [isBulkMode, setIsBulkMode] = useState(false);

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
                confirmText: isTrashMode ? "YA, HAPUS SELAMANYA" : "YA, HAPUS",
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
                confirmText: "YA, PULIHKAN",
                type: "success",
            }
        );
    };

    const handleSelectAll = async (debouncedSearch, filterStatus, isTrashMode = false) => {
        const loadToast = toast.loading("Memilih seluruh data dari server...");
        try {
            const res = await api.get(`/admin/all-ids?target=categories&search=${debouncedSearch}&trash=${isTrashMode}`);
            setSelectedIds(res.data);
            toast.update(loadToast, { render: `${res.data.length} kategori terpilih`, type: "success", isLoading: false, autoClose: 2000 });
        } catch (err) {
            toast.update(loadToast, { render: "Gagal memilih seluruh data", type: "error", isLoading: false, autoClose: 3000 });
        }
    };

    const handleBulkDelete = async (selectedIds, data, setSelectedIds, setIsBulkMode, type = "delete") => {
        if (selectedIds.length === 0) return;
        const isRestore = type === "restore";
        const isTrashView = type === "delete" && data.some(d => selectedIds.includes(d.id) && d.deleted_at);

        askConfirmation(
            async () => {
                const loadToast = toast.loading(`Sedang memproses ${selectedIds.length} data...`);
                try {
                    const url = `/admin/bulk-action${isTrashView ? '?force=true' : ''}`;
                    await api.post(url, { type, target: "categories", ids: selectedIds });
                    toast.update(loadToast, { render: "Aksi massal berhasil dijalankan.", type: "success", isLoading: false, autoClose: 3000 });
                    setSelectedIds([]);
                    setIsBulkMode(false);
                    fetchData();
                } catch (err) {
                    toast.update(loadToast, { render: "Gagal memproses aksi masal.", type: "error", isLoading: false, autoClose: 3000 });
                }
            },
            {
                title: isRestore ? "PULIHKAN MASAL?" : (isTrashView ? "HAPUS PERMANEN MASAL?" : "HAPUS MASAL?"),
                message: isRestore 
                    ? `Seluruh (${selectedIds.length}) kategori terpilih akan dipulihkan.`
                    : `Anda akan menghapus (${selectedIds.length}) kategori terpilih secara permanen.`,
                type: isRestore ? "success" : "danger",
                confirmText: isRestore ? "YA, PULIHKAN SEMUA" : "YA, HAPUS SEMUA",
            }
        );
    };

    return {
        selectedIds, setSelectedIds,
        isBulkMode, setIsBulkMode,
        handleDelete, handleSelectAll, handleBulkDelete, handleRestore
    };
};

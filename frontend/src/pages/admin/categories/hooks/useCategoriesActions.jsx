import React, { useState } from "react";
import { toast } from "react-toastify";
import api from "@/api/axios";

export const useCategoriesActions = (fetchData, askConfirmation, deleteItem) => {
    const [selectedIds, setSelectedIds] = useState([]);
    const [isBulkMode, setIsBulkMode] = useState(false);

    const handleDelete = (id, data) => {
        const item = data.find(c => c.id === id);
        askConfirmation(
            async () => {
                await deleteItem("categories", id);
            },
            {
                title: "HAPUS KATEGORI INI?",
                message: <>Menghapus kategori <strong>{item?.name}</strong> akan menyebabkan <strong>seluruh pertanyaan</strong> di dalamnya <strong>ikut terhapus permanen</strong> dari bank soal.</>,
                confirmText: "YA, HAPUS PERMANEN",
                type: "danger",
            }
        );
    };

    const handleSelectAll = async (debouncedSearch) => {
        const loadToast = toast.loading("Memilih seluruh data dari server...");
        try {
            const res = await api.get(`/admin/all-ids?target=categories&search=${debouncedSearch}`);
            setSelectedIds(res.data);
            toast.update(loadToast, { render: `${res.data.length} kategori terpilih`, type: "success", isLoading: false, autoClose: 2000 });
        } catch (err) {
            toast.update(loadToast, { render: "Gagal memilih seluruh data", type: "error", isLoading: false, autoClose: 3000 });
        }
    };

    const handleBulkDelete = async (selectedIds, data, setSelectedIds, setIsBulkMode) => {
        if (selectedIds.length === 0) return;
        askConfirmation(
            async () => {
                const loadToast = toast.loading(`Sedang menghapus ${selectedIds.length} kategori...`);
                try {
                    await api.post("/admin/bulk-action", { type: "delete", target: "categories", ids: selectedIds });
                    toast.update(loadToast, { render: `Berhasil menghapus ${selectedIds.length} kategori terpilih.`, type: "success", isLoading: false, autoClose: 3000 });
                    setSelectedIds([]);
                    setIsBulkMode(false);
                    fetchData();
                } catch (err) {
                    toast.update(loadToast, { render: "Gagal memproses aksi masal.", type: "error", isLoading: false, autoClose: 3000 });
                }
            },
            {
                title: `HAPUS ${selectedIds.length} KATEGORI?`,
                message: <>Anda akan <strong>menghapus massal</strong> <span className="font-semibold text-zinc-900">{selectedIds.length} kategori</span> terpilih. Seluruh soal di dalamnya juga akan ikut terhapus permanen.</>,
                type: "danger",
                confirmText: "YA, HAPUS SEMUANYA",
            }
        );
    };

    return {
        selectedIds, setSelectedIds,
        isBulkMode, setIsBulkMode,
        handleDelete, handleSelectAll, handleBulkDelete
    };
};

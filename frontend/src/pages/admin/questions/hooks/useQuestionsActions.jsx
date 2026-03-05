import React, { useState, useCallback } from "react";
import { toast } from "react-toastify";
import api from "@/api/axios";

export const useQuestionsActions = (fetchData, askConfirmation, deleteItem) => {
    const [selectedIds, setSelectedIds] = useState([]);
    const [isBulkMode, setIsBulkMode] = useState(false);

    const handleDelete = useCallback((id, data) => {
        const item = data?.find(q => q.id === id);
        askConfirmation(
            async () => {
                await deleteItem("questions", id);
            },
            {
                title: "Hapus Pertanyaan?",
                message: <>Menghapus soal ini akan melenyapkannya dari bank soal secara <strong>permanen</strong>. Data ini <strong>tidak dapat dipulihkan</strong>.</>,
                confirmText: "Ya, Hapus Sekarang",
                type: "danger",
            }
        );
    }, [askConfirmation, deleteItem]);

    const handleSelectAll = useCallback(async (debouncedSearch, filterStatus) => {
        const loadToast = toast.loading("Memilih seluruh data dari server...");
        try {
            const res = await api.get(`/admin/all-ids?target=questions&search=${debouncedSearch}&category_id=${filterStatus}`);
            setSelectedIds(res.data);
            toast.update(loadToast, { render: `${res.data.length} pertanyaan terpilih`, type: "success", isLoading: false, autoClose: 2000 });
        } catch (err) {
            toast.update(loadToast, { render: "Gagal memilih seluruh data", type: "error", isLoading: false, autoClose: 3000 });
        }
    }, []);

    const handleBulkDelete = useCallback((selectedIds, data, setSelectedIds, setIsBulkMode) => {
        if (selectedIds.length === 0) return;
        askConfirmation(
            async () => {
                const loadToast = toast.loading(`Sedang menghapus ${selectedIds.length} soal...`);
                try {
                    await api.post("/admin/bulk-action", { type: "delete", target: "questions", ids: selectedIds });
                    toast.update(loadToast, { render: `Berhasil menghapus ${selectedIds.length} soal terpilih.`, type: "success", isLoading: false, autoClose: 3000 });
                    setSelectedIds([]);
                    setIsBulkMode(false);
                    fetchData("silent");
                } catch (err) {
                    toast.update(loadToast, { render: "Gagal memproses aksi masal.", type: "error", isLoading: false, autoClose: 3000 });
                }
            },
            {
                title: `Hapus ${selectedIds.length} Soal?`,
                message: <>Anda akan menghapus secara massal seluruh pertanyaaan terpilih. Masukan ini tidak dapat dibatalkan.</>,
                type: "danger",
                confirmText: "Ya, Hapus Massal",
            }
        );
    }, [askConfirmation, fetchData]);

    return {
        selectedIds, setSelectedIds,
        isBulkMode, setIsBulkMode,
        handleDelete, handleSelectAll, handleBulkDelete
    };
};

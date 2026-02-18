import React, { useState } from "react";
import { toast } from "react-toastify";
import api from "@/api/axios";
import { useAdminActions } from "@/hooks/useAdminActions";

export const useAccessCodesActions = (fetchData, askConfirmation) => {
    const { deleteItem, createOrUpdate } = useAdminActions(fetchData);
    const [selectedIds, setSelectedIds] = useState([]);
    const [isBulkMode, setIsBulkMode] = useState(false);

    const handleFormSubmit = async (e, formData, editMode, selectedItem, setFormErrors, setIsModalOpen) => {
        e.preventDefault();
        setFormErrors({});
        const result = await createOrUpdate("access-codes", editMode, selectedItem?.id, formData);
        if (result.success) {
            setIsModalOpen(false);
        } else if (result.errors) {
            setFormErrors(result.errors);
        }
    };

    const handleDelete = (id, data) => {
        const item = data.find(c => c.id === id);
        askConfirmation(
            async () => {
                await deleteItem("access-codes", id);
            },
            {
                title: "Hapus Kode Akses?",
                message: <>Kode akses <strong>{item?.code}</strong> akan dihapus. Peserta tidak akan bisa masuk menggunakan kode ini lagi.</>,
                confirmText: "Ya, Hapus",
                type: "danger",
            }
        );
    };

    const handleSelectAll = async (debouncedSearch) => {
        const loadToast = toast.loading("Memilih seluruh kode akses...");
        try {
            const res = await api.get(`/admin/all-ids?target=access-codes&search=${debouncedSearch}`);
            setSelectedIds(res.data);
            toast.update(loadToast, { render: `${res.data.length} kode terpilih`, type: "success", isLoading: false, autoClose: 2000 });
        } catch (err) {
            toast.update(loadToast, { render: "Gagal memilih data", type: "error", isLoading: false, autoClose: 3000 });
        }
    };

    const handleBulkDelete = async (selectedIds, setSelectedIds, setIsBulkMode) => {
        askConfirmation(
            async () => {
                const loadToast = toast.loading(`Sedang menghapus ${selectedIds.length} kode...`);
                try {
                    await api.post("/admin/bulk-action", { type: "delete", target: "access-codes", ids: selectedIds });
                    toast.update(loadToast, { render: `Berhasil menghapus ${selectedIds.length} kode akses terpilih.`, type: "success", isLoading: false, autoClose: 3000 });
                    setSelectedIds([]);
                    setIsBulkMode(false);
                    fetchData();
                } catch (err) {
                    toast.update(loadToast, { render: "Gagal memproses aksi masal.", type: "error", isLoading: false, autoClose: 3000 });
                }
            },
            {
                title: `Hapus ${selectedIds.length} Kode Akses?`,
                message: <>Anda akan menghapus <strong>{selectedIds.length} kode akses</strong> secara massal. Aksi ini tidak dapat dibatalkan.</>,
                confirmText: "Ya, Hapus Semua",
                type: "danger",
            }
        );
    };

    return { 
        handleFormSubmit, handleDelete, handleBulkDelete, handleSelectAll,
        selectedIds, setSelectedIds, isBulkMode, setIsBulkMode
    };
};

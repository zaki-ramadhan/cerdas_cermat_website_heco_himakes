import React, { useState } from "react";
import { toast } from "react-toastify";
import api from "@/api/axios";
import { useAdminActions } from "@/hooks/useAdminActions";

export const useAccessCodesActions = (fetchData, askConfirmation) => {
    const { deleteItem, createOrUpdate } = useAdminActions(fetchData);
    const [selectedIds, setSelectedIds] = useState([]);
    const [isBulkMode, setIsBulkMode] = useState(false);

    const handleFormSubmit = async (e, formData, editMode, selectedItem, setFormErrors, setIsModalOpen) => {
        if (e) e.preventDefault();
        setFormErrors({});

        const result = await createOrUpdate("access-codes", editMode, selectedItem?.id, formData);

        if (result && result.success) {
            setIsModalOpen(false);
        } else if (result && result.errors) {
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

    const handleBulkDelete = async (selectedIds, data, setSelectedIds, setIsBulkMode) => {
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

    const handleToggleActive = async (id) => {
        const loadToast = toast.loading("Memproses perubahan status...");
        try {
            await api.patch(`/admin/access-codes/toggle/${id}`);
            toast.update(loadToast, {
                render: "Status kode akses berhasil diperbarui",
                type: "success",
                isLoading: false,
                autoClose: 2000
            });
            fetchData();
        } catch (err) {
            const errorMessage = err.response?.data?.message || "Gagal mengubah status. Periksa koneksi Anda.";
            toast.update(loadToast, {
                render: errorMessage,
                type: "error",
                isLoading: false,
                autoClose: 3000
            });
        }
    };

    const handleSend = (item) => {
        askConfirmation(
            async () => {
                const loadToast = toast.loading("Mendaftarkan antrean pengiriman email...");
                try {
                    await api.post("/admin/access-codes/send", { id: item.id });
                    toast.update(loadToast, {
                        render: "Proses pengiriman dimulai! Email akan dikirim secara bertahap di latar belakang.",
                        type: "success",
                        isLoading: false,
                        autoClose: 5000
                    });
                } catch (err) {
                    const errorMessage = err.response?.data?.message || "Gagal memulai pengiriman. Silakan coba lagi nanti.";
                    toast.update(loadToast, {
                        render: errorMessage,
                        type: "error",
                        isLoading: false,
                        autoClose: 3000
                    });
                }
            },
            {
                title: "Kirim Kode Akses?",
                message: (
                    <div className="space-y-2">
                        <p>Kode <strong>{item.code}</strong> akan dikirimkan ke <strong>seluruh peserta</strong> yang belum memulai ujian.</p>
                        <p className="text-xs text-zinc-500 italic">*Proses ini berjalan di server, Anda bisa menutup halaman ini setelah proses dimulai.</p>
                    </div>
                ),
                confirmText: "Ya, Kirim Sekarang",
                type: "info",
            }
        );
    };

    const handleRestore = (id) => {
        askConfirmation(
            async () => {
                const toastId = toast.loading("Memulihkan kode akses...");
                try {
                    await api.post(`/admin/access-codes/restore/${id}`);
                    toast.update(toastId, { render: "Kode akses berhasil dipulihkan.", type: "success", isLoading: false, autoClose: 3000 });
                    fetchData();
                } catch (err) {
                    toast.update(toastId, { render: "Gagal memulihkan kode akses", type: "error", isLoading: false, autoClose: 3000 });
                }
            },
            {
                title: "PULIHKAN KODE AKSES?",
                message: "Kode akses ini akan dikembalikan ke daftar aktif dan dapat digunakan kembali.",
                confirmText: "YA, PULIHKAN",
                type: "success",
            }
        );
    };

    return {
        handleFormSubmit, handleDelete, handleBulkDelete, handleSelectAll,
        handleToggleActive, handleSend, handleRestore,
        selectedIds, setSelectedIds, isBulkMode, setIsBulkMode
    };
};

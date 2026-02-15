import { toast } from "react-toastify";
import api from "@/api/axios";
import { useAdminActions } from "@/hooks/useAdminActions";

export const useAccessCodesActions = (fetchData, askConfirmation, showProcessInfo, hasActiveTask) => {
    const { deleteItem, createOrUpdate } = useAdminActions(fetchData);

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

    const handleToggleActive = async (id) => {
        const toastId = toast.loading("Sedang mengubah status kode...");
        try {
            const res = await api.patch(`/admin/access-codes/toggle/${id}`);
            toast.update(toastId, {
                render: res.data.message,
                type: "success",
                isLoading: false,
                autoClose: 3000,
            });
            fetchData();
        } catch (err) {
            toast.update(toastId, {
                render: err.response?.data?.message || "Gagal mengubah status kode.",
                type: "error",
                isLoading: false,
                autoClose: 3000,
            });
        }
    };

    const handleSendAccessCode = (code) => {
        if (hasActiveTask) return;

        askConfirmation(
            async () => {
                const loadToast = toast.loading(`Sedang menyiapkan pengiriman kode ${code.code}...`);
                try {
                    const res = await api.post("/admin/access-codes/send", { access_code_id: code.id });
                    toast.dismiss(loadToast);
                    showProcessInfo(res.data.message);
                } catch (err) {
                    const errorMsg = err.response?.data?.message || "Gagal mengirim kode akses.";
                    toast.update(loadToast, {
                        render: errorMsg,
                        type: "error",
                        isLoading: false,
                        autoClose: 5000,
                    });
                }
            },
            {
                title: "Kirim Kode?",
                message: `Kirim '${code.code}' ke seluruh peserta terverifikasi?`,
                type: "info",
            }
        );
    };

    const handleDelete = (id, data) => {
        const item = data.find(c => c.id === id);
        askConfirmation(
            async () => {
                const toastId = toast.loading("Sedang menghapus kode akses...");
                try {
                    await deleteItem("access-codes", id);
                    toast.update(toastId, {
                        render: "Kode akses berhasil dihapus.",
                        type: "success",
                        isLoading: false,
                        autoClose: 3000,
                    });
                } catch (error) {
                    toast.update(toastId, {
                        render: "Gagal menghapus kode akses.",
                        type: "error",
                        isLoading: false,
                        autoClose: 3000,
                    });
                }
            },
            {
                title: "Hapus Kode Akses?",
                message: (
                    <>
                        Menghapus kode <strong>{item?.code}</strong> akan menghentikan seluruh akses login menggunakan token ini. 
                        Peserta yang belum masuk <strong>tidak akan bisa memulai ujian</strong> menggunakan kode ini lagi.
                    </>
                ),
                confirmText: "Ya, Hapus Kode",
                type: "danger",
            }
        );
    };

    const handleBulkAction = async (selectedIds, setSelectedIds, setIsBulkMode) => {
        askConfirmation(
            async () => {
                const loadToast = toast.loading(`Sedang menghapus ${selectedIds.length} kode akses...`);
                try {
                    await api.post("/admin/bulk-action", {
                        type: "delete",
                        target: "access-codes",
                        ids: selectedIds,
                    });
                    toast.update(loadToast, {
                        render: `Berhasil menghapus ${selectedIds.length} kode akses terpilih.`,
                        type: "success",
                        isLoading: false,
                        autoClose: 3000,
                    });
                    setSelectedIds([]);
                    setIsBulkMode(false);
                    fetchData();
                } catch (err) {
                    toast.update(loadToast, {
                        render: "Gagal menghapus data masal.",
                        type: "error",
                        isLoading: false,
                        autoClose: 3000,
                    });
                }
            },
            {
                title: `Hapus ${selectedIds.length} Kode Sekaligus?`,
                message: (
                    <>
                        Tindakan ini akan <strong>menghapus massal</strong> token terpilih. 
                        Seluruh calon peserta yang memegang kode ini <strong>tidak akan memiliki akses</strong> masuk ke pengerjaan ujian.
                    </>
                ),
                confirmText: "Ya, Hapus Semua Token",
                type: "danger",
            }
        );
    };

    return {
        handleFormSubmit,
        handleToggleActive,
        handleSendAccessCode,
        handleDelete,
        handleBulkAction
    };
};

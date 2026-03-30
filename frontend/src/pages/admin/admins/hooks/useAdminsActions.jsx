import React, { useState } from "react";
import { toast } from "react-toastify";
import api from "@/api/axios";
import { useAdminActions } from "@/hooks/useAdminActions";
import ActionImpactNotice from "@/components/admin/ActionImpactNotice";

export const useAdminsActions = (fetchData, askConfirmation) => {
    const { deleteItem, createOrUpdate } = useAdminActions(fetchData);
    const [selectedIds, setSelectedIds] = useState([]);
    const [isBulkMode, setIsBulkMode] = useState(false);

    const handleFormSubmit = async (e, formData, editMode, selectedItem, setFormErrors, setIsModalOpen) => {
        e.preventDefault();
        setFormErrors({});
        const result = await createOrUpdate("admins", editMode, selectedItem?.id, formData);
        if (result.success) {
            setIsModalOpen(false);
        } else if (result.errors) {
            setFormErrors(result.errors);
        }
    };

    const handleDelete = (id, data) => {
        const item = data.find(a => a.id === id);
        if (!item) return;

        askConfirmation(
            async () => {
                await deleteItem("admins", id);
            },
            {
                title: "Hapus Administrator?",
                message: (
                    <div className="space-y-4">
                        <div className="text-zinc-600 leading-relaxed text-left text-xs md:text-sm">
                            Akun administrator <strong>{item.name}</strong> akan dihapus secara permanen.
                        </div>
                        
                        <ActionImpactNotice 
                            title="Dampak Penghapusan"
                            items={[
                                { label: "Hak Akses", desc: "Pengguna tidak akan bisa lagi login ke dashboard." },
                                { label: "Sesi Aktif", desc: "Jika sedang login, sesi mereka akan otomatis terhenti." },
                                { label: "Aktivitas", desc: "Jejak aktivitas tetap ada namun akun berstatus dihapus." }
                            ]}
                        />
                    </div>
                ),
                confirmText: "Ya, Hapus Permanen",
                type: "danger",
            }
        );
    };

    const handleSelectAll = async (debouncedSearch) => {
        const loadToast = toast.loading("Memilih seluruh data admin...");
        try {
            const res = await api.get(`/admin/all-ids?target=admins&search=${debouncedSearch}`);
            setSelectedIds(res.data);
            toast.update(loadToast, { render: `${res.data.length} admin terpilih`, type: "success", isLoading: false, autoClose: 2000 });
        } catch (err) {
            toast.update(loadToast, { render: "Gagal memilih data", type: "error", isLoading: false, autoClose: 3000 });
        }
    };

    const handleBulkDelete = async (selectedIds, data, setSelectedIds, setIsBulkMode) => {
        askConfirmation(
            async () => {
                const loadToast = toast.loading(`Sedang menghapus ${selectedIds.length} admin...`);
                try {
                    await api.post("/admin/bulk-action", { type: "delete", target: "admins", ids: selectedIds });
                    toast.update(loadToast, { render: `Berhasil menghapus ${selectedIds.length} akun administrator terpilih.`, type: "success", isLoading: false, autoClose: 3000 });
                    setSelectedIds([]);
                    setIsBulkMode(false);
                    fetchData();
                } catch (err) {
                    toast.update(loadToast, { render: "Gagal memproses aksi masal.", type: "error", isLoading: false, autoClose: 3000 });
                }
            },
            {
                title: `Hapus ${selectedIds.length} Admin?`,
                message: (
                    <div className="space-y-4">
                        <div className="text-zinc-600 leading-relaxed text-left text-xs md:text-sm">
                            Anda akan menghapus <strong>{selectedIds.length} administrator</strong> terpilih secara massal.
                        </div>
                        
                        <ActionImpactNotice 
                            title="Peringatan Aksi Masal"
                            items={[
                                { label: "Hak Akses", desc: "Seluruh admin terpilih akan kehilangan akses seketika." },
                                { label: "Permanen", desc: "Tindakan ini tidak dapat dibatalkan setelah diproses." }
                            ]}
                        />
                    </div>
                ),
                confirmText: "Ya, Cabut Semua Akses",
                type: "danger",
            }
        );
    };

    return { 
        handleFormSubmit, handleDelete, handleBulkDelete, handleSelectAll,
        selectedIds, setSelectedIds, isBulkMode, setIsBulkMode
    };
};
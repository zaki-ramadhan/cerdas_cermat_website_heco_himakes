import React, { useState } from "react";
import { toast } from "react-toastify";
import api from "@/api/axios";
import { useAdminActions } from "@/hooks/useAdminActions";
import ActionImpactNotice from "@/components/admin/ActionImpactNotice";
import { clearLocalEmailProgress, emitLocalEmailProgress } from "@/utils/emailProgressEvents";
import { fromJakartaDateTimeLocalValue } from "@/utils/utils";

export const useAccessCodesActions = (fetchData, askConfirmation) => {
    const { deleteItem, createOrUpdate } = useAdminActions(fetchData);
    const [selectedIds, setSelectedIds] = useState([]);
    const [isBulkMode, setIsBulkMode] = useState(false);

    const handleFormSubmit = async (e, formData, editMode, selectedItem, setFormErrors, setIsModalOpen) => {
        if (e) e.preventDefault();
        setFormErrors({});

        const dataToSubmit = {
            ...formData,
            code: formData.code?.replace(/-/g, ''),
            start_at: formData.start_at ? fromJakartaDateTimeLocalValue(formData.start_at) : null,
            expires_at: formData.expires_at ? fromJakartaDateTimeLocalValue(formData.expires_at) : null,
        };

        const result = await createOrUpdate("access-codes", editMode, selectedItem?.id, dataToSubmit);

        if (result && result.success) {
            setIsModalOpen(false);
        } else if (result && result.errors) {
            setFormErrors(result.errors);
        }
    };

    const handleDelete = (id, data) => {
        const item = data.find(c => c.id === id);
        if (!item) return;

        askConfirmation(
            async () => {
                await deleteItem("access-codes", id);
            },
            {
                title: "Hapus Kode Akses?",
                message: (
                    <div className="space-y-4">
                        <div className="text-zinc-600 leading-relaxed text-left text-xs md:text-sm">
                            Kode akses <strong>{item.code}</strong> akan dipindahkan ke tempat sampah sementara.
                        </div>
                        
                        <ActionImpactNotice 
                            title="Dampak Terhadap Data Lain"
                            items={[
                                { label: "Akses", desc: "Peserta baru tidak akan bisa login menggunakan kode ini." },
                                { label: "Sesi Aktif", desc: "Sesi peserta yang sedang ujian mungkin akan terganggu/terkunci." }
                            ]}
                        />
                    </div>
                ),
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
                const loadToast = toast.loading(`Sedang memindahkan ${selectedIds.length} data ke sampah...`);
                try {
                    await api.post("/admin/bulk-action", { type: "delete", target: "access-codes", ids: selectedIds });
                    toast.update(loadToast, { render: `${selectedIds.length} data berhasil dipindahkan ke sampah`, type: "success", isLoading: false, autoClose: 3000 });
                    setSelectedIds([]);
                    setIsBulkMode(false);
                    fetchData();
                } catch (err) {
                    toast.update(loadToast, { render: "Gagal memproses aksi masal", type: "error", isLoading: false, autoClose: 3000 });
                }
            },
            {
                title: `Hapus ${selectedIds.length} Kode Akses?`,
                message: (
                    <div className="space-y-4">
                        <p className="text-zinc-600 text-left text-xs md:text-sm">Anda akan menghapus <strong>{selectedIds.length} kode akses</strong> secara massal.</p>
                        <ActionImpactNotice 
                            title="Peringatan Aksi Masal"
                            items={[
                                { label: "Status", desc: "Seluruh kode terpilih akan dinonaktifkan seketika." },
                                { label: "Data", desc: "Tindakan ini akan memengaruhi akses banyak peserta sekaligus." }
                            ]}
                        />
                    </div>
                ),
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
            const errorMessage = err.response?.data?.message || "Gagal mengubah status";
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
                emitLocalEmailProgress({
                    type: "access_code",
                    stage: "preparing",
                    source: "local",
                    total: 0,
                    processed: 0,
                    sent: 0,
                    failed: 0,
                    is_finished: false,
                    message: "Menyiapkan pengiriman email kode akses...",
                });
                try {
                    const res = await api.post("/admin/access-codes/send", { id: item.id });
                    const total = Number(res.data?.data?.total || 0);
                    toast.update(loadToast, {
                        render: "Proses pengiriman dimulai! Email akan dikirim secara bertahap di latar belakang.",
                        type: "success",
                        isLoading: false,
                        autoClose: 5000
                    });
                    emitLocalEmailProgress({
                        type: "access_code",
                        stage: "processing",
                        source: "local",
                        total,
                        processed: 0,
                        sent: 0,
                        failed: 0,
                        is_finished: false,
                        message: total > 0
                            ? `Antrean email kode akses berhasil dibuat untuk ${total} peserta.`
                            : "Antrean email kode akses berhasil dibuat.",
                    });
                } catch (err) {
                    const errorMessage = err.response?.data?.message || "Gagal memulai pengiriman";
                    toast.update(loadToast, {
                        render: errorMessage,
                        type: "error",
                        isLoading: false,
                        autoClose: 3000
                    });
                    clearLocalEmailProgress({ type: "access_code" });
                }
            },
            {
                title: "Kirim Kode Akses?",
                taskType: "email",
                message: (
                    <div className="space-y-3 text-left">
                        <p className="text-zinc-600 text-xs md:text-sm">Kode <strong>{item.code}</strong> akan dikirimkan ke <strong>seluruh peserta</strong> yang saat ini tidak sedang berada dalam sesi ujian aktif.</p>
                        <ActionImpactNotice 
                            type="info"
                            title="Informasi Pengiriman"
                            items={[
                                { label: "Antrean", desc: "Proses berjalan di server (latar belakang)." },
                                { label: "Durasi", desc: "Waktu pengiriman bergantung pada jumlah peserta." }
                            ]}
                        />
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
                const toastId = toast.loading("Sedang memulihkan data...");
                try {
                    await api.post(`/admin/access-codes/restore/${id}`);
                    toast.update(toastId, { render: "Kode akses berhasil dipulihkan", type: "success", isLoading: false, autoClose: 3000 });
                    fetchData();
                } catch (err) {
                    toast.update(toastId, { render: "Gagal memulihkan kode akses", type: "error", isLoading: false, autoClose: 3000 });
                }
            },
            {
                title: "Pulihkan Kode Akses?",
                message: (
                    <div className="space-y-3 text-left">
                        <p className="text-zinc-600 text-xs md:text-sm">
                            Kode akses ini akan dikembalikan ke daftar aktif dan bisa dipakai lagi untuk distribusi atau login peserta yang relevan.
                        </p>
                        <ActionImpactNotice
                            type="success"
                            title="Informasi Pemulihan"
                            items={[
                                { label: "Status", desc: "Kode kembali aktif dan muncul lagi di daftar utama." },
                                { label: "Penggunaan", desc: "Kode dapat dipakai lagi sesuai batas penggunaan dan masa aktif yang tersimpan." }
                            ]}
                        />
                    </div>
                ),
                confirmText: "Ya, Pulihkan",
                type: "success",
                footerNote: "Pastikan kode ini memang masih layak dipakai sebelum dikembalikan ke daftar aktif.",
            }
        );
    };

    return {
        handleFormSubmit, handleDelete, handleBulkDelete, handleSelectAll,
        handleToggleActive, handleSend, handleRestore,
        selectedIds, setSelectedIds, isBulkMode, setIsBulkMode
    };
};

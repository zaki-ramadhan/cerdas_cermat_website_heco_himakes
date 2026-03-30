import { useState } from "react";
import { toast } from "react-toastify";
import api from "@/api/axios";

export const useAdminTrash = (endpoint, fetchData) => {
    const [isCleanupOpen, setIsCleanupOpen] = useState(false);
    const [selectedCleanupOpt, setSelectedCleanupOpt] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false);

    const handleCleanupOpen = (option) => {
        setSelectedCleanupOpt(option);
        setIsCleanupOpen(true);
    };

    const handleCleanupExecute = async () => {
        setIsProcessing(true);
        const isRestore = selectedCleanupOpt?.v === 'restore_all';
        const toastId = toast.loading(isRestore ? "Sedang memulihkan data..." : "Sedang menghapus data secara permanen...");

        try {
            const res = await api.delete(`${endpoint}/cleanup`, {
                data: { type: selectedCleanupOpt?.v }
            });
            toast.update(toastId, {
                render: isRestore ? "Data berhasil dipulihkan" : "Data berhasil dihapus permanen",
                type: "success",
                isLoading: false,
                autoClose: 3000
            });
            fetchData(true);
            setIsCleanupOpen(false);
        } catch (err) {
            toast.update(toastId, {
                render: err.response?.data?.message || "Gagal melakukan aksi",
                type: "error",
                isLoading: false,
                autoClose: 3000
            });
        } finally {
            setIsProcessing(false);
        }
    };

    return {
        isCleanupOpen,
        setIsCleanupOpen,
        selectedCleanupOpt,
        isProcessing,
        handleCleanupOpen,
        handleCleanupExecute
    };
};

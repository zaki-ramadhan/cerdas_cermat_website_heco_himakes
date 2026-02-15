import { useState } from "react";
import { toast } from "react-toastify";
import api from "@/api/axios";

export const useAccessCodesSelection = (debouncedSearch, filterStatus) => {
    const [selectedIds, setSelectedIds] = useState([]);
    const [isBulkMode, setIsBulkMode] = useState(false);

    const handleSelectAll = async (currentPageIds, shouldSelect) => {
        if (shouldSelect) {
            const loadToast = toast.loading("Memilih seluruh data dari server...");
            try {
                const res = await api.get(`/admin/all-ids?target=access-codes&search=${debouncedSearch}&status=${filterStatus}`);
                setSelectedIds(res.data);
                toast.update(loadToast, {
                    render: `${res.data.length} kode terpilih`,
                    type: "success",
                    isLoading: false,
                    autoClose: 2000,
                });
            } catch (err) {
                toast.update(loadToast, {
                    render: "Gagal memilih seluruh data",
                    type: "error",
                    isLoading: false,
                    autoClose: 3000,
                });
            }
        } else {
            setSelectedIds([]);
        }
    };

    const toggleSelection = (id) => {
        setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    };

    return {
        selectedIds,
        setSelectedIds,
        isBulkMode,
        setIsBulkMode,
        handleSelectAll,
        toggleSelection
    };
};

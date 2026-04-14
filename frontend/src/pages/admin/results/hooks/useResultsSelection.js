import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import api from "@/api/axios";

export const useResultsSelection = (debouncedSearch, filterStatus, sortConfig, filterAccessCode) => {
    const [selectedIds, setSelectedIds] = useState([]);
    const [isBulkMode, setIsBulkMode] = useState(false);

    useEffect(() => {
        if (selectedIds.length > 0) {
            // Avoid synchronous setState in effect body (eslint rule in this repo).
            const t = setTimeout(() => setSelectedIds([]), 0);
            return () => clearTimeout(t);
        }
    }, [filterStatus, debouncedSearch, sortConfig, filterAccessCode, selectedIds.length]);

    const handleSelectAll = async (currentPageIds, shouldSelect) => {
        if (shouldSelect) {
            const loadToast = toast.loading("Memilih seluruh data dari server...");
            try {
                const params = new URLSearchParams({
                    target: "results",
                    search: debouncedSearch,
                    status: filterStatus,
                });
                if (filterAccessCode && filterAccessCode !== "all") {
                    params.set("access_code_id", String(filterAccessCode));
                }
                const res = await api.get(`/admin/all-ids?${params.toString()}`);
                setSelectedIds(res.data);
                toast.update(loadToast, {
                    render: `${res.data.length} hasil terpilih`,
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

    return { selectedIds, setSelectedIds, isBulkMode, setIsBulkMode, handleSelectAll, toggleSelection };
};

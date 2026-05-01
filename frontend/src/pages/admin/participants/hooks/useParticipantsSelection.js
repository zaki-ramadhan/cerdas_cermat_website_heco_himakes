import { useCallback, useMemo, useState } from "react";
import { toast } from "react-toastify";
import api from "@/api/axios";

export const useParticipantsSelection = (debouncedSearch, filterStatus, sortConfig) => {
    const [selectionByScope, setSelectionByScope] = useState({});
    const [isBulkMode, setIsBulkMode] = useState(false);

    const selectionScope = useMemo(() => JSON.stringify({
        search: debouncedSearch || "",
        status: filterStatus || "all",
        sort: sortConfig || null,
    }), [debouncedSearch, filterStatus, sortConfig]);

    const selectedIds = selectionByScope[selectionScope] || [];

    const setSelectedIds = useCallback((value) => {
        setSelectionByScope((prev) => {
            const current = prev[selectionScope] || [];
            const next = typeof value === "function" ? value(current) : value;

            return {
                ...prev,
                [selectionScope]: next,
            };
        });
    }, [selectionScope]);

    const handleSelectAll = async (currentPageIds, shouldSelect) => {
        if (shouldSelect) {
            const loadToast = toast.loading("Memilih seluruh data dari server...");
            try {
                const res = await api.get(`/admin/all-ids?target=participants&search=${debouncedSearch}&status=${filterStatus}`);
                setSelectedIds(res.data);
                toast.update(loadToast, {
                    render: `${res.data.length} peserta terpilih`,
                    type: "success",
                    isLoading: false,
                    autoClose: 2000,
                });
            } catch (err) {
                toast.update(loadToast, { render: "Gagal memilih seluruh data", type: "error", isLoading: false, autoClose: 3000 });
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

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { toast } from "react-toastify";
import api from "@/api/axios";

export const useAccessCodesData = () => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isError, setIsError] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(window.innerWidth < 768 ? 5 : 10);
    const [isInitialized, setIsInitialized] = useState(false);
    
    // Filters & Sort
    const [filterStatus, setFilterStatus] = useState("all");
    const [isFilterLoading, setIsFilterLoading] = useState(false);
    const [sortConfig, setSortConfig] = useState({ key: "newest", direction: "desc" });
    const [isSortLoading, setIsSortLoading] = useState(false);

    const abortControllerRef = useRef(null);

    // Debounce search
    useEffect(() => {
        const handler = setTimeout(() => setDebouncedSearch(searchTerm), 500);
        return () => clearTimeout(handler);
    }, [searchTerm]);

    // Reset loading states on change
    useEffect(() => {
        setIsSortLoading(false);
        setIsFilterLoading(false);
        setCurrentPage(1);
    }, [filterStatus, sortConfig.key, sortConfig.direction, debouncedSearch]);

    const fetchData = useCallback(async (isManual = false, isAuto = false) => {
        if (!localStorage.getItem("token")) return;
        
        if (abortControllerRef.current) abortControllerRef.current.abort();
        abortControllerRef.current = new AbortController();
        const signal = abortControllerRef.current.signal;

        const toastId = "access-codes-fetch";
        const subject = "Kode Akses";

        if (isManual || (!isInitialized && !isAuto)) {
            toast.loading(`Memuat ${subject}...`, { toastId });
        }

        if (isManual || !isAuto) setLoading(true);
        setIsError(false);

        try {
            const res = await api.get(
                `/admin/access-codes?search=${debouncedSearch}&status=${filterStatus}`,
                { signal }
            );
            setData(res.data);

            if (isManual || (!isInitialized && !isAuto)) {
                toast.update(toastId, {
                    render: `${subject} berhasil dimuat.`,
                    type: "success",
                    isLoading: false,
                    autoClose: 2000,
                });
            }
            setIsInitialized(true);
            setLoading(false);
        } catch (err) {
            if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
            setIsError(true);
            setLoading(false);
            const errorMsg = `Gagal memuat ${subject}.`;
            if (isManual || (!isInitialized && !isAuto)) {
                toast.update(toastId, {
                    render: errorMsg,
                    type: "error",
                    isLoading: false,
                    autoClose: 3000,
                });
            } else {
                toast.error(errorMsg, { toastId });
            }
        } finally {
            abortControllerRef.current = null;
        }
    }, [debouncedSearch, filterStatus, isInitialized]);

    useEffect(() => {
        fetchData();
        return () => {
            if (abortControllerRef.current) abortControllerRef.current.abort();
        };
    }, [fetchData]);

    const processedData = useMemo(() => {
        let result = [...data];

        if (filterStatus !== "all") {
            const now = new Date();
            if (filterStatus === "active") {
                result = result.filter(item => 
                    item.is_active && 
                    (!item.expires_at || new Date(item.expires_at) > now) &&
                    (item.usage_limit === 0 || item.usage_count < item.usage_limit)
                );
            } else if (filterStatus === "inactive") {
                result = result.filter(item => !item.is_active);
            } else if (filterStatus === "expired") {
                result = result.filter(item => item.expires_at && new Date(item.expires_at) <= now);
            } else if (filterStatus === "full") {
                result = result.filter(item => item.usage_limit > 0 && item.usage_count >= item.usage_limit);
            }
        }

        if (sortConfig.key) {
            result.sort((a, b) => {
                let aVal, bVal;
                if (sortConfig.key === "az" || sortConfig.key === "za") {
                    aVal = (a.code || "").toLowerCase();
                    bVal = (b.code || "").toLowerCase();
                    if (sortConfig.key === "za") [aVal, bVal] = [bVal, aVal];
                } else if (sortConfig.key === "newest") {
                    aVal = new Date(b.created_at || 0);
                    bVal = new Date(a.created_at || 0);
                } else if (sortConfig.key === "oldest") {
                    aVal = new Date(a.created_at || 0);
                    bVal = new Date(b.created_at || 0);
                } else if (sortConfig.key === "usage_desc") {
                    aVal = b.usage_count || 0;
                    bVal = a.usage_count || 0;
                } else if (sortConfig.key === "usage_asc") {
                    aVal = a.usage_count || 0;
                    bVal = b.usage_count || 0;
                } else if (sortConfig.key === "duration_desc") {
                    aVal = b.duration || 0;
                    bVal = a.duration || 0;
                } else if (sortConfig.key === "duration_asc") {
                    aVal = a.duration || 0;
                    bVal = b.duration || 0;
                }
                return aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
            });
        }
        return result;
    }, [data, filterStatus, sortConfig]);

    const paginatedData = useMemo(() => 
        processedData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage),
        [processedData, currentPage, itemsPerPage]
    );

    const totalPages = Math.max(1, Math.ceil(processedData.length / itemsPerPage));

    return {
        data,
        processedData,
        paginatedData,
        totalPages,
        loading,
        isError,
        fetchData,
        
        searchTerm,
        setSearchTerm,
        debouncedSearch,
        
        filterStatus,
        setFilterStatus,
        isFilterLoading,
        setIsFilterLoading,
        
        sortConfig,
        setSortConfig,
        isSortLoading,
        setIsSortLoading,
        
        currentPage,
        setCurrentPage,
        itemsPerPage,
        setItemsPerPage,
        isInitialized
    };
};

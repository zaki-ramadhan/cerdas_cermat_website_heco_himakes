import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { toast } from "react-toastify";
import { useLocation } from "react-router";
import api from "@/api/axios";
import { useAutoRefresh } from "@/hooks/useAutoRefresh";

export const useViolationsData = (user) => {
    const location = useLocation();
    const [viewMode, setViewMode] = useState("summary");
    
    const [searchTerm, setSearchTerm] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [filterStatus, setFilterStatus] = useState("all");
    const [sortConfig, setSortConfig] = useState({ key: "newest", direction: "desc" });
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    const getCacheKey = useCallback((vMode, page, items, search, fltr, sConfig) => {
        return `admin_cache_violations_${vMode}_${page}_${items}_${search}_${fltr}_${sConfig.key}_${sConfig.direction}`;
    }, []);

    const currentCacheKey = useMemo(() => 
        getCacheKey(viewMode, currentPage, itemsPerPage, debouncedSearch, filterStatus, sortConfig),
    [getCacheKey, viewMode, currentPage, itemsPerPage, debouncedSearch, filterStatus, sortConfig]);

    const [data, setData] = useState([]);
    const [totalServerItems, setTotalServerItems] = useState(0);
    const [loading, setLoading] = useState(true);
    const [isFetching, setIsFetching] = useState(false);
    const [isError, setIsError] = useState(false);
    const [isInitialized, setIsInitialized] = useState(false);
    const isInitializedRef = useRef(false);

    // Initial Cache Check Effect (Consistent order)
    useEffect(() => {
        const cached = sessionStorage.getItem(currentCacheKey);
        if (cached) {
            try {
                const parsed = JSON.parse(cached);
                setData(parsed.data || []);
                setTotalServerItems(parsed.total || 0);
                setLoading(false);
                setIsInitialized(true);
                isInitializedRef.current = true;
            } catch (e) {}
        }
    }, []); // Only once on mount

    const abortControllerRef = useRef(null);

    const fetchData = useCallback(async (mode = "initial") => {
        if (!localStorage.getItem("token")) return;
        
        if (abortControllerRef.current) abortControllerRef.current.abort();
        abortControllerRef.current = new AbortController();
        
        const isAuto = mode === "auto";
        const isSilent = mode === "silent";
        const isRefresh = mode === true || mode === "refresh";

        const cacheKey = getCacheKey(viewMode, currentPage, itemsPerPage, debouncedSearch, filterStatus, sortConfig);
        const cachedData = sessionStorage.getItem(cacheKey);

        if (!cachedData && !isAuto && !isSilent) {
            setLoading(true);
        }
        
        if (isRefresh) setLoading(true);
        setIsFetching(true);
        setIsError(false);

        try {
            const endpoint = viewMode === "summary" ? "/admin/proctoring-summary" : "/admin/proctoring-logs";
            
            const params = new URLSearchParams({
                page: currentPage,
                per_page: itemsPerPage,
                search: debouncedSearch,
                status: filterStatus,
                sort_key: sortConfig.key,
                sort_dir: sortConfig.direction
            });

            const res = await api.get(`${endpoint}?${params.toString()}`, { signal: abortControllerRef.current.signal });

            const rawData = res.data.data !== undefined ? res.data.data : res.data;
            const total = res.data.total !== undefined ? res.data.total : (Array.isArray(rawData) ? rawData.length : 0);

            const formatted = viewMode === "summary"
                ? rawData.map(item => ({
                    ...item,
                    name: item.user?.name || "Unknown",
                    email: item.user?.email || "-",
                    last_violation: item.updated_at,
                }))
                : rawData.map(log => ({
                    ...log,
                    name: log.attempt?.user?.name ?? "Unknown",
                    email: log.attempt?.user?.email ?? "-",
                    media_url: log.media?.[0] ? `${import.meta.env.VITE_API_URL.replace(/\/api$/, "")}/storage/${log.media[0].media_url}` : null,
                }));

            setData(formatted);
            setTotalServerItems(total);
            sessionStorage.setItem(cacheKey, JSON.stringify({ data: formatted, total }));
            
            setLoading(false);
            setIsFetching(false);
            setIsInitialized(true);
            isInitializedRef.current = true;
        } catch (err) {
            if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
            setIsError(true);
            setLoading(false);
            setIsFetching(false);
            if (!isAuto && !isSilent) toast.error("Gagal memuat data pelanggaran.");
        }
    }, [viewMode, currentPage, itemsPerPage, debouncedSearch, filterStatus, sortConfig, getCacheKey]);

    const autoRefreshCb = useCallback(() => fetchData("auto"), [fetchData]);
    const { isAutoRefresh, countdown, toggleAutoRefresh } = useAutoRefresh(autoRefreshCb, 15);

    useEffect(() => {
        fetchData();
        return () => abortControllerRef.current?.abort();
    }, [fetchData]);

    useEffect(() => {
        setCurrentPage(1);
    }, [filterStatus, debouncedSearch, sortConfig, viewMode]);

    useEffect(() => {
        const handler = setTimeout(() => setDebouncedSearch(searchTerm), 500);
        return () => clearTimeout(handler);
    }, [searchTerm]);

    return {
        data, setData, totalServerItems, loading, isFetching, isError, fetchData,
        searchTerm, setSearchTerm, filterStatus, setFilterStatus,
        sortConfig, setSortConfig, currentPage, setCurrentPage, itemsPerPage, setItemsPerPage,
        viewMode, setViewMode, isInitialized, isAutoRefresh, countdown, toggleAutoRefresh
    };
};

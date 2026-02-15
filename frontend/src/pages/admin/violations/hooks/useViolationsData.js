import { useState, useEffect, useRef, useCallback } from "react";
import { toast } from "react-toastify";
import { useLocation } from "react-router";
import api from "@/api/axios";

export const useViolationsData = (user) => {
    const location = useLocation();
    const [viewMode, setViewMode] = useState("summary");
    const [data, setData] = useState([]);
    const [totalServerItems, setTotalServerItems] = useState(0);
    const [loading, setLoading] = useState(true);
    const [isError, setIsError] = useState(false);
    const [isInitialized, setIsInitialized] = useState(false);
    
    const [searchTerm, setSearchTerm] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [filterStatus, setFilterStatus] = useState("all");
    const [sortConfig, setSortConfig] = useState({ key: "newest", direction: "desc" });

    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(window.innerWidth < 768 ? 5 : 10);

    const isInitializedRef = useRef(false);
    const abortControllerRef = useRef(null);

    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const searchParam = params.get("search");
        const statusParam = params.get("status");
        if (searchParam) { setSearchTerm(searchParam); setDebouncedSearch(searchParam); }
        if (statusParam) { setFilterStatus(statusParam); if (statusParam !== "all") setViewMode("logs"); }
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        const handler = setTimeout(() => setDebouncedSearch(searchTerm), 500);
        return () => clearTimeout(handler);
    }, [searchTerm]);

    const fetchData = useCallback(async (isManual = false, isAuto = false) => {
        if (!localStorage.getItem("token")) return;
        
        if (abortControllerRef.current) abortControllerRef.current.abort();
        abortControllerRef.current = new AbortController();
        const signal = abortControllerRef.current.signal;

        if (!isAuto) setLoading(true);
        setIsError(false);

        try {
            const endpoint = viewMode === "summary" ? "/admin/proctoring-summary" : "/admin/proctoring-logs";
            
            let serverSortKey = viewMode === "summary" ? "updated_at" : "created_at";
            let serverSortDir = sortConfig.direction || "desc";

            if (sortConfig.key === "oldest") serverSortDir = "asc";
            else if (sortConfig.key === "newest") serverSortDir = "desc";
            else if (sortConfig.key === "violations_desc") serverSortKey = "violations_count";
            else if (sortConfig.key === "violations_asc") { serverSortKey = "violations_count"; serverSortDir = "asc"; }
            else if (sortConfig.key === "name_asc") { serverSortKey = "name"; serverSortDir = "asc"; }
            else if (sortConfig.key === "name_desc") serverSortKey = "name";

            const res = await api.get(
                `${endpoint}?page=${currentPage}&per_page=${itemsPerPage}&search=${debouncedSearch}&status=${filterStatus}&sort_key=${serverSortKey}&sort_dir=${serverSortDir}`,
                { signal }
            );

            if (signal.aborted) return;

            const formatted = viewMode === "summary"
                ? res.data.data.map(item => ({
                    ...item,
                    name: item.user?.name || "Unknown",
                    email: item.user?.email || "-",
                    last_violation: item.updated_at,
                }))
                : res.data.data.map(log => ({
                    ...log,
                    name: log.attempt?.user?.name ?? "Unknown",
                    email: log.attempt?.user?.email ?? "-",
                    media_url: log.media?.[0] ? `${import.meta.env.VITE_API_URL.replace(/\/api$/, "")}/storage/${log.media[0].media_url}` : null,
                }));

            setData(formatted);
            setTotalServerItems(res.data.total);
            
            isInitializedRef.current = true;
            setIsInitialized(true);
            setLoading(false);
        } catch (err) {
            if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
            setLoading(false);
            setIsError(true);
            // Notify only on failure
            toast.error("Gagal memuat data pelanggaran. Silakan coba beberapa saat lagi.");
        } finally {
            if (abortControllerRef.current?.signal === signal) abortControllerRef.current = null;
        }
    }, [currentPage, itemsPerPage, debouncedSearch, filterStatus, viewMode, sortConfig]);

    useEffect(() => {
        fetchData();
        return () => {
            if (abortControllerRef.current) abortControllerRef.current.abort();
        };
    }, [fetchData]);

    useEffect(() => {
        setCurrentPage(1);
    }, [filterStatus, debouncedSearch, sortConfig, viewMode]);

    return {
        data, setData, totalServerItems, loading, isError, fetchData,
        searchTerm, setSearchTerm, debouncedSearch,
        filterStatus, setFilterStatus,
        sortConfig, setSortConfig,
        currentPage, setCurrentPage, itemsPerPage, setItemsPerPage,
        viewMode, setViewMode, isInitialized
    };
};

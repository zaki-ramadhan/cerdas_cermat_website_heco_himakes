import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useLocation } from "react-router";
import { toast } from "react-toastify";
import api from "@/api/axios";
import { useAutoRefresh } from "./useAutoRefresh";

export const useAdminDataTable = ({
    endpoint,
    subject,
    defaultSort = { key: "created_at", direction: "desc" },
    defaultItemsPerPage = window.innerWidth < 768 ? 5 : 10,
    initialFilters = {},
    dataTransformer = (data) => data,
    autoRefreshInterval = 15
}) => {
    const location = useLocation();
    const abortControllerRef = useRef(null);
    const transformerRef = useRef(dataTransformer);
    const endpointRef = useRef(endpoint);
    const subjectRef = useRef(subject);

    const initialSearchValue = useMemo(() => {
        return location.state?.initialSearch || "";
    }, [location.state]);

    const getCacheKey = useCallback((page, items, search, sConfig, fltrs) => {
        const cleanEndpoint = endpointRef.current.replace(/^\/+|\/+$/g, '');
        return `admin_cache_${cleanEndpoint}_${page}_${items}_${search}_${sConfig.key}_${sConfig.direction}_${JSON.stringify(fltrs)}`;
    }, []);

    const [searchTerm, setSearchTerm] = useState(initialSearchValue);
    const [debouncedSearch, setDebouncedSearch] = useState(initialSearchValue);
    const [filters, setFilters] = useState(initialFilters);
    const [sortConfig, setSortConfig] = useState(defaultSort);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(defaultItemsPerPage);

    const [data, setData] = useState([]);
    const [totalServerItems, setTotalServerItems] = useState(0);
    const [loading, setLoading] = useState(true);
    const [isFetching, setIsFetching] = useState(false);
    const [isError, setIsError] = useState(false);
    const [isInitialized, setIsInitialized] = useState(false);
    const isInitializedRef = useRef(false);

    const fetchData = useCallback(async (mode = "initial") => {
        if (!localStorage.getItem("token")) return;
        
        if (abortControllerRef.current) abortControllerRef.current.abort();
        abortControllerRef.current = new AbortController();
        const signal = abortControllerRef.current.signal;

        const isAuto = mode === "auto";
        const isSilent = mode === "silent";
        const isRefresh = mode === true || mode === "refresh";
        
        const cacheKey = getCacheKey(currentPage, itemsPerPage, debouncedSearch, sortConfig, filters);
        const cachedData = sessionStorage.getItem(cacheKey);

        if (!cachedData && !isAuto && !isSilent) {
            setLoading(true);
        }
        
        if (isRefresh) setLoading(true);
        setIsFetching(true);
        setIsError(false);

        try {
            const queryParams = new URLSearchParams({
                page: currentPage,
                per_page: itemsPerPage,
                search: debouncedSearch,
                sort_key: sortConfig.key,
                sort_dir: sortConfig.direction,
                ...filters
            });

            const res = await api.get(`${endpointRef.current}?${queryParams.toString()}`, { signal });
            if (signal.aborted) return;

            const rawData = res.data.data !== undefined ? res.data.data : res.data;
            const total = res.data.total !== undefined ? res.data.total : (Array.isArray(rawData) ? rawData.length : 0);
            const transformed = transformerRef.current(rawData);

            setData(transformed);
            setTotalServerItems(total);
            sessionStorage.setItem(cacheKey, JSON.stringify({ data: rawData, total }));

            setLoading(false); 
            setIsFetching(false);
            setIsInitialized(true);
            isInitializedRef.current = true;
        } catch (err) {
            if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
            setIsError(true);
            setLoading(false);
            setIsFetching(false);
            if (!isAuto && !isSilent) {
                toast.error(`Gagal memuat data ${subjectRef.current.toLowerCase()}.`);
            }
        } finally {
            if (abortControllerRef.current?.signal === signal) {
                abortControllerRef.current = null;
            }
        }
    }, [currentPage, itemsPerPage, debouncedSearch, sortConfig, filters, getCacheKey]);

    const autoRefreshCb = useCallback(() => fetchData("auto"), [fetchData]);

    const { isAutoRefresh, countdown, toggleAutoRefresh } = useAutoRefresh(autoRefreshCb, autoRefreshInterval);

    useEffect(() => {
        const currentCacheKey = getCacheKey(currentPage, itemsPerPage, debouncedSearch, sortConfig, filters);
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
    }, []); 

    useEffect(() => {
        if (location.state?.initialSearch) {
            window.history.replaceState({ ...location.state, initialSearch: undefined }, '');
        }
    }, [location.state]);

    useEffect(() => {
        transformerRef.current = dataTransformer;
        endpointRef.current = endpoint;
        subjectRef.current = subject;
    }, [dataTransformer, endpoint, subject]);

    useEffect(() => {
        const handler = setTimeout(() => setDebouncedSearch(searchTerm), 500);
        return () => clearTimeout(handler);
    }, [searchTerm]);

    useEffect(() => {
        fetchData();
        return () => {
            if (abortControllerRef.current) abortControllerRef.current.abort();
        };
    }, [fetchData]);

    useEffect(() => {
        setCurrentPage(1);
    }, [debouncedSearch, filters]);

    return {
        data, setData, totalServerItems, loading, isFetching, isError, isInitialized, fetchData,
        searchTerm, setSearchTerm, debouncedSearch,
        filters, setFilters,
        sortConfig, setSortConfig,
        currentPage, setCurrentPage, itemsPerPage, setItemsPerPage,
        isAutoRefresh, countdown, toggleAutoRefresh
    };
};

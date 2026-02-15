import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useLocation } from "react-router";
import { toast } from "react-toastify";
import api from "@/api/axios";

export const useAdminDataTable = ({
    endpoint,
    subject,
    defaultSort = { key: "created_at", direction: "desc" },
    defaultItemsPerPage = window.innerWidth < 768 ? 5 : 10,
    initialFilters = {},
    dataTransformer = (data) => data
}) => {
    const location = useLocation();
    
    const initialSearchValue = useMemo(() => {
        return location.state?.initialSearch || "";
    }, [location.state]);

    const [data, setData] = useState([]);
    const [totalServerItems, setTotalServerItems] = useState(0);
    const [loading, setLoading] = useState(true);
    const [isError, setIsError] = useState(false);
    const [isInitialized, setIsInitialized] = useState(false);

    const [searchTerm, setSearchTerm] = useState(initialSearchValue);
    const [debouncedSearch, setDebouncedSearch] = useState(initialSearchValue);
    const [filters, setFilters] = useState(initialFilters);
    
    const [sortConfig, setSortConfig] = useState(defaultSort);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(defaultItemsPerPage);

    useEffect(() => {
        if (location.state?.initialSearch) {
            window.history.replaceState({ ...location.state, initialSearch: undefined }, '');
        }
    }, [location.state]);

    const abortControllerRef = useRef(null);
    const isInitializedRef = useRef(false);
    const transformerRef = useRef(dataTransformer);
    const endpointRef = useRef(endpoint);
    const subjectRef = useRef(subject);

    useEffect(() => {
        transformerRef.current = dataTransformer;
        endpointRef.current = endpoint;
        subjectRef.current = subject;
    }, [dataTransformer, endpoint, subject]);

    useEffect(() => {
        const handler = setTimeout(() => setDebouncedSearch(searchTerm), 500);
        return () => clearTimeout(handler);
    }, [searchTerm]);

    const fetchData = useCallback(async (mode = "initial") => {
        if (!localStorage.getItem("token")) return;
        
        if (abortControllerRef.current) abortControllerRef.current.abort();
        abortControllerRef.current = new AbortController();
        const signal = abortControllerRef.current.signal;

        const isAuto = mode === "auto";
        const isSilent = mode === "silent";

        if (!isAuto && !isSilent) setLoading(true);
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

            setData(transformerRef.current(rawData));
            setTotalServerItems(total);

            setLoading(false); 
            setIsInitialized(true);
            isInitializedRef.current = true;
            
        } catch (err) {
            if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;

            setIsError(true);
            setLoading(false);
            
            if (!isAuto && !isSilent) {
                toast.error(`Gagal memuat data ${subjectRef.current.toLowerCase()}. Silakan segarkan halaman atau coba lagi nanti.`);
            }
        } finally {
            if (abortControllerRef.current?.signal === signal) {
                abortControllerRef.current = null;
            }
        }
    }, [currentPage, itemsPerPage, debouncedSearch, sortConfig, filters]);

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
        data, setData, totalServerItems, loading, isError, isInitialized, fetchData,
        searchTerm, setSearchTerm, debouncedSearch,
        filters, setFilters,
        sortConfig, setSortConfig,
        currentPage, setCurrentPage, itemsPerPage, setItemsPerPage,
    };
};

import { useState, useEffect, useCallback, useMemo } from "react";
import { useLocation } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import api from "@/api/axios";
import echo from "@/api/echo";

const ENDPOINT_TABLE_ALIASES = {
    participants: ['users'],
    admins: ['users'],
    questions: ['questions'],
    categories: ['categories'],
    'access-codes': ['access_codes'],
    'exam-results': ['exam_attempts', 'exam_answers', 'proctoring_logs'],
    violations: ['proctoring_logs', 'exam_attempts'],
    'audit-logs': ['activity_logs'],
    settings: ['settings'],
};

export const useAdminDataTable = ({
    endpoint,
    subject,
    defaultSort = { key: "created_at", direction: "desc" },
    defaultItemsPerPage = window.innerWidth < 768 ? 5 : 10,
    initialFilters = {},
    dataTransformer = (data) => data,
    realtime = []
}) => {
    const location = useLocation();
    const queryClient = useQueryClient();

    const initialSearchValue = useMemo(() => {
        const params = new URLSearchParams(location.search);
        return params.get('search') || location.state?.initialSearch || "";
    }, [location.search, location.state]);

    const initialFiltersState = useMemo(() => {
        const params = new URLSearchParams(location.search);
        const urlFilters = {};
        Object.keys(initialFilters).forEach(key => {
            if (params.has(key)) urlFilters[key] = params.get(key);
        });
        return { ...initialFilters, ...urlFilters };
    }, [location.search, initialFilters]);

    const [searchTerm, setSearchTerm] = useState(initialSearchValue);
    const [debouncedSearch, setDebouncedSearch] = useState(initialSearchValue);

    useEffect(() => {
        if (initialSearchValue) {
            setSearchTerm(initialSearchValue);
            setDebouncedSearch(initialSearchValue);
            setCurrentPage(1);
        }
    }, [initialSearchValue]);
    const [filters, setFilters] = useState(initialFiltersState);
    const [isTrashMode, setIsTrashModeState] = useState(false);
    const setIsTrashMode = useCallback((val) => {
        setIsTrashModeState(val);
        queryClient.invalidateQueries({ queryKey: ['admin_table', endpoint.replace(/^\/+|\/+$/g, '')] });
    }, [queryClient, endpoint]);

    const [sortConfig, setSortConfig] = useState(defaultSort);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(defaultItemsPerPage);

    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearch(searchTerm);
            setCurrentPage(1);
        }, 500);
        return () => clearTimeout(handler);
    }, [searchTerm]);

    const queryKey = useMemo(() => [
        'admin_table',
        endpoint.replace(/^\/+|\/+$/g, ''),
        { currentPage, itemsPerPage, debouncedSearch, sortConfig, filters, isTrashMode }
    ], [endpoint, currentPage, itemsPerPage, debouncedSearch, sortConfig, filters, isTrashMode]);

    const { data: queryData, isLoading: loading, isFetching, isError, refetch } = useQuery({
        queryKey,
        queryFn: async ({ signal }) => {
            const cleanFilters = {};
            Object.keys(filters).forEach(key => {
                if (filters[key] !== 'all' && filters[key] !== '') {
                    cleanFilters[key] = filters[key];
                }
            });

            const queryParams = new URLSearchParams({
                page: currentPage,
                per_page: itemsPerPage,
                search: debouncedSearch,
                sort_key: sortConfig.key,
                sort_dir: sortConfig.direction,
                trash: isTrashMode,
                ...cleanFilters
            });

            const res = await api.get(`${endpoint}?${queryParams.toString()}`, { signal });
            const rawData = res.data.data !== undefined ? res.data.data : res.data;
            const total = res.data.total !== undefined ? res.data.total : (Array.isArray(rawData) ? rawData.length : 0);

            return {
                data: dataTransformer(rawData),
                total
            };
        },
        enabled: !!localStorage.getItem("token"),
        staleTime: 2 * 60 * 1000,
        placeholderData: (previousData) => previousData,
    });

    const { data: trashMeta } = useQuery({
        queryKey: ['admin_table_trash_meta', endpoint.replace(/^\/+|\/+$/g, '')],
        queryFn: async ({ signal }) => {
            const res = await api.get(`${endpoint}?page=1&per_page=1&trash=true`, { signal });
            return Number(res.data.total ?? 0);
        },
        enabled: !!localStorage.getItem("token"),
        staleTime: 2 * 60 * 1000,
        placeholderData: (previousData) => previousData,
    });

    const fetchData = useCallback((mode = "initial") => {
        if (mode === true || mode === "refresh") {
            queryClient.invalidateQueries({ queryKey: ['admin_table', endpoint.replace(/^\/+|\/+$/g, '')] });
        } else {
            refetch();
        }
    }, [queryClient, endpoint, refetch]);

    useEffect(() => {
        const specificChannels = {};
        if (realtime && realtime.length > 0) {
            realtime.forEach(({ channel, event, usePrivate = true }) => {
                if (!specificChannels[channel]) {
                    specificChannels[channel] = usePrivate ? echo.private(channel) : echo.channel(channel);
                }
                specificChannels[channel].listen(event, () => fetchData("refresh"));
            });
        }

        const adminNotifChannel = echo.private('admin-notifications');
        adminNotifChannel.listen('.database.changed', (event) => {
            const currentEndpoint = endpoint.split('/').pop() || '';
            const normalized = currentEndpoint.replace(/-/g, '_');
            const acceptedTables = ENDPOINT_TABLE_ALIASES[currentEndpoint] || [normalized];
            if (acceptedTables.includes(event.table)) {
                fetchData("refresh");
            }
        });

        return () => {
            Object.keys(specificChannels).forEach(channelName => {
                realtime.filter(r => r.channel === channelName).forEach(({ event }) => {
                    specificChannels[channelName].stopListening(event);
                });
            });
            adminNotifChannel.stopListening('.database.changed');
        };
    }, [realtime, fetchData, endpoint]);

    const data = queryData?.data || [];
    const totalServerItems = queryData?.total || 0;

    return {
        data,
        totalServerItems,
        trashItemsCount: Number(trashMeta || 0),
        loading,
        isFetching,
        isError,
        isInitialized: !!queryData,
        fetchData,
        searchTerm,
        setSearchTerm,
        debouncedSearch,
        filters,
        setFilters,
        isTrashMode,
        setIsTrashMode,
        sortConfig,
        setSortConfig,
        currentPage,
        setCurrentPage,
        itemsPerPage,
        setItemsPerPage
    };
};

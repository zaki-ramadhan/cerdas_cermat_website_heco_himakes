import { useState, useCallback, useEffect } from "react";
import { useAdminDataTable } from "@/hooks/useAdminDataTable";
import api from "@/api/axios";

export const useViolationsData = () => {
    const [viewMode, setViewMode] = useState("summary");
    const [accessCodes, setAccessCodes] = useState([]);

    const endpoint = viewMode === "summary" ? "/admin/proctoring-summary" : "/admin/proctoring-logs";

    const dataTransformer = useCallback((rawData) => {
        if (!Array.isArray(rawData)) return [];

        return viewMode === "summary"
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
                media_url: log.media?.[0]
                    ? `${import.meta.env.VITE_API_URL.replace(/\/api$/, "")}/storage/${log.media[0].media_url}`
                    : (log.media_path ? `${import.meta.env.VITE_API_URL.replace(/\/api$/, "")}/storage/${log.media_path}` : null),
            }));
    }, [viewMode]);

    const adminTable = useAdminDataTable({
        endpoint,
        subject: "Pelanggaran",
        defaultSort: { key: "updated_at", direction: "desc" },
        dataTransformer,
        initialFilters: { status: "all", access_code_id: "all" },
        realtime: [
            { channel: 'admin-notifications', event: '.violation.logged' }
        ]
    });

    useEffect(() => {
        api.get('/admin/access-codes?per_page=200&sort_key=newest&sort_dir=desc&trash=false')
            .then(res => setAccessCodes(res.data?.data || []))
            .catch(() => setAccessCodes([]));
    }, []);

    return {
        ...adminTable,
        viewMode,
        setViewMode,
        accessCodes,
        filterStatus: adminTable.filters.status || "all",
        setFilterStatus: (val) => adminTable.setFilters(prev => ({ ...prev, status: val })),
        filterAccessCode: adminTable.filters.access_code_id || "all",
        setFilterAccessCode: (val) => adminTable.setFilters(prev => ({ ...prev, access_code_id: val })),
        fetchData: adminTable.fetchData
    };
};

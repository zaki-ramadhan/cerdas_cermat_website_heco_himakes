import { useState, useCallback } from "react";
import { useAdminDataTable } from "@/hooks/useAdminDataTable";

export const useViolationsData = () => {
    const [viewMode, setViewMode] = useState("summary");

    // Menentukan endpoint berdasarkan mode tampilan
    const endpoint = viewMode === "summary" ? "/admin/proctoring-summary" : "/admin/proctoring-logs";

    // Data Transformer untuk memformat data sesuai kebutuhan UI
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
                // Memastikan URL media aman dan lengkap
                media_url: log.media?.[0] 
                    ? `${import.meta.env.VITE_API_URL.replace(/\/api$/, "")}/storage/${log.media[0].media_url}` 
                    : (log.media_path ? `${import.meta.env.VITE_API_URL.replace(/\/api$/, "")}/storage/${log.media_path}` : null),
            }));
    }, [viewMode]);

    const adminTable = useAdminDataTable({
        endpoint,
        subject: "Pelanggaran",
        defaultSort: { key: "updated_at", direction: "desc" },
        dataTransformer
    });

    return {
        ...adminTable,
        viewMode,
        setViewMode,
        // Properti tambahan untuk kompatibilitas dengan komponen yang sudah ada
        filterStatus: adminTable.filters.status || "all",
        setFilterStatus: (val) => adminTable.setFilters(prev => ({ ...prev, status: val })),
        // Mengarahkan fetchData ke refetch dari useAdminDataTable
        fetchData: adminTable.fetchData
    };
};

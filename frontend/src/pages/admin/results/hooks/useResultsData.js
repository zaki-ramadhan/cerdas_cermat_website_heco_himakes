import { useAdminDataTable } from "@/hooks/useAdminDataTable";

export const useResultsData = () => {
    const adminTable = useAdminDataTable({
        endpoint: "/admin/exam-results",
        subject: "Hasil Ujian",
        defaultSort: { key: "newest", direction: "desc" },
        initialFilters: { status: "all" }
    });

    return {
        ...adminTable,
        filterStatus: adminTable.filters.status,
        setFilterStatus: (val) => adminTable.setFilters(prev => ({ ...prev, status: val })),
        filterCategory: adminTable.filters.status, // Compatibility with some components using category filter
        setFilterCategory: (val) => adminTable.setFilters(prev => ({ ...prev, status: val }))
    };
};

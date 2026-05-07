import { useAdminDataTable } from "@/hooks/useAdminDataTable";

export const useAuditLogsData = () => {
    const adminTable = useAdminDataTable({
        endpoint: "/admin/audit-logs",
        subject: "Log Aktivitas",
        defaultSort: { key: "created_at", direction: "desc" },
        defaultItemsPerPage: window.innerWidth < 768 ? 5 : 20,
        initialFilters: { action: "all", target: "all", role: "all" }
    });

    return {
        ...adminTable,
        filterAction: adminTable.filters.action,
        setFilterAction: (val) => adminTable.setFilters(prev => ({ ...prev, action: val })),
        filterTarget: adminTable.filters.target,
        setFilterTarget: (val) => adminTable.setFilters(prev => ({ ...prev, target: val })),
        filterRole: adminTable.filters.role,
        setFilterRole: (val) => adminTable.setFilters(prev => ({ ...prev, role: val }))
    };
};

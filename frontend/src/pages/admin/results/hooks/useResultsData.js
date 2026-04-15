import { useMemo } from "react";
import { useAdminDataTable } from "@/hooks/useAdminDataTable";
import { useAdminAccessCodeOptions, useAdminCategoriesOptions } from "@/hooks/useAdminReferenceData";
import { useAdminQueueStatusQuery } from "@/hooks/useAdminQueueStatusQuery";

export const useResultsData = () => {
    const adminTable = useAdminDataTable({
        endpoint: "/admin/exam-results",
        subject: "Hasil Ujian",
        defaultSort: { key: "newest", direction: "desc" },
        initialFilters: { status: "all", category_id: "all", violation_status: "all", access_code_id: "all" },
        realtime: [
            { channel: 'dashboard-stats', event: '.participant.finished' },
            { channel: 'admin-notifications', event: '.violation.logged' }
        ]
    });
    const { categories } = useAdminCategoriesOptions();
    const { accessCodes } = useAdminAccessCodeOptions();
    const queueStatus = useAdminQueueStatusQuery({ refetchInterval: 10000 });
    const hasActiveTask = queueStatus.hasActiveTask;
    const checkQueueStatus = queueStatus.refetch;

    return {
        ...adminTable,
        categories: useMemo(() => categories, [categories]),
        accessCodes: useMemo(() => accessCodes, [accessCodes]),
        hasActiveTask,
        checkQueueStatus,
        filterStatus: adminTable.filters.status,
        setFilterStatus: (val) => adminTable.setFilters(prev => ({ ...prev, status: val })),
        filterCategory: adminTable.filters.category_id,
        setFilterCategory: (val) => adminTable.setFilters(prev => ({ ...prev, category_id: val })),
        filterViolation: adminTable.filters.violation_status,
        setFilterViolation: (val) => adminTable.setFilters(prev => ({ ...prev, violation_status: val })),
        filterAccessCode: adminTable.filters.access_code_id,
        setFilterAccessCode: (val) => adminTable.setFilters(prev => ({ ...prev, access_code_id: val }))
    };
};

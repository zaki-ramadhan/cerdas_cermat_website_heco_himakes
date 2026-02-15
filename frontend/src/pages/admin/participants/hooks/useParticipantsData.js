import { useAdminDataTable } from "@/hooks/useAdminDataTable";

export const useParticipantsData = (user) => {
    const adminTable = useAdminDataTable({
        endpoint: "/admin/participants",
        subject: "Peserta",
        defaultSort: { key: "newest", direction: "desc" },
        initialFilters: { status: "all" }
    });

    return {
        ...adminTable,
        filterStatus: adminTable.filters.status,
        setFilterStatus: (val) => adminTable.setFilters({ status: val })
    };
};

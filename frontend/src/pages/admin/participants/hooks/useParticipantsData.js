import { useAdminDataTable } from "@/hooks/useAdminDataTable";

export const useParticipantsData = (user) => {
    const params = new URLSearchParams(window.location.search);
    const initialStatus = params.get('status') || "all";

    const adminTable = useAdminDataTable({
        endpoint: "/admin/participants",
        subject: "Peserta",
        defaultSort: { key: "newest", direction: "desc" },
        initialFilters: { status: initialStatus },
        realtime: [
            { channel: 'admin-notifications', event: '.participant.registered' },
            { channel: 'dashboard-stats', event: '.participant.finished' }
        ]
    });

    return {
        ...adminTable,
        filterStatus: adminTable.filters.status,
        setFilterStatus: (val) => adminTable.setFilters({ status: val })
    };
};

import { useQuery } from "@tanstack/react-query";
import api from "@/api/axios";

const DEFAULT_REFETCH_INTERVAL = 15000;

export const useAdminQueueStatusQuery = ({
    enabled = true,
    refetchInterval = DEFAULT_REFETCH_INTERVAL,
} = {}) => {
    const query = useQuery({
        queryKey: ['admin_queue_status'],
        queryFn: async () => {
            const res = await api.get("/admin/queue-status");
            const activeJobs = Number(res.data.active_jobs ?? res.data.pending ?? 0);

            return {
                activeJobs,
                hasActiveTask: activeJobs > 0,
            };
        },
        enabled,
        staleTime: 5000,
        refetchInterval: enabled ? refetchInterval : false,
        refetchIntervalInBackground: false,
    });

    return {
        ...query,
        activeJobsCount: query.data?.activeJobs || 0,
        hasActiveTask: query.data?.hasActiveTask || false,
    };
};

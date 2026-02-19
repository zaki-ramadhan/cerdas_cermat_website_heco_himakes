import { useState, useEffect } from "react";
import { useAdminDataTable } from "@/hooks/useAdminDataTable";
import api from "@/api/axios";

export const useResultsData = () => {
    const [categories, setCategories] = useState([]);
    const [hasActiveTask, setHasActiveTask] = useState(false);

    const adminTable = useAdminDataTable({
        endpoint: "/admin/exam-results",
        subject: "Hasil Ujian",
        defaultSort: { key: "newest", direction: "desc" },
        initialFilters: { status: "all", category_id: "all", violation_status: "all" }
    });

    const checkQueueStatus = async () => {
        try {
            const res = await api.get("/admin/queue-status");
            setHasActiveTask(res.data.active_jobs > 0);
        } catch (e) {
            setHasActiveTask(false);
        }
    };

    useEffect(() => {
        checkQueueStatus();
        const interval = setInterval(checkQueueStatus, 10000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        api.get('/admin/categories?simple=true').then(res => {
            setCategories(res.data);
        });
    }, []);

    return {
        ...adminTable,
        categories,
        hasActiveTask,
        checkQueueStatus,
        filterStatus: adminTable.filters.status,
        setFilterStatus: (val) => adminTable.setFilters(prev => ({ ...prev, status: val })),
        filterCategory: adminTable.filters.category_id,
        setFilterCategory: (val) => adminTable.setFilters(prev => ({ ...prev, category_id: val })),
        filterViolation: adminTable.filters.violation_status,
        setFilterViolation: (val) => adminTable.setFilters(prev => ({ ...prev, violation_status: val }))
    };
};

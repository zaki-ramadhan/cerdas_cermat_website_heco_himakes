import { useState, useEffect } from "react";
import { useAdminDataTable } from "@/hooks/useAdminDataTable";
import api from "@/api/axios";

export const useResultsData = () => {
    const [categories, setCategories] = useState([]);
    const [accessCodes, setAccessCodes] = useState([]);
    const [hasActiveTask, setHasActiveTask] = useState(false);

    const adminTable = useAdminDataTable({
        endpoint: "/admin/exam-results",
        subject: "Hasil Ujian",
        defaultSort: { key: "newest", direction: "desc" },
        initialFilters: { status: "all", category_id: "all", violation_status: "all", access_code_id: "all" },
        realtime: [
            // When a participant finishes (submitted/forced_submitted/cheated), results list should refresh.
            { channel: 'dashboard-stats', event: '.participant.finished' },
            // When a new violation is logged, the violations_count column may change.
            { channel: 'admin-notifications', event: '.violation.logged' }
        ]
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
        const t = setTimeout(() => checkQueueStatus(), 0);
        const interval = setInterval(checkQueueStatus, 10000);
        return () => {
            clearTimeout(t);
            clearInterval(interval);
        };
    }, []);

    useEffect(() => {
        api.get('/admin/categories?simple=true').then(res => {
            setCategories(res.data);
        });
    }, []);

    useEffect(() => {
        api.get('/admin/access-codes?per_page=200&sort_key=newest&sort_dir=desc&trash=false')
            .then(res => setAccessCodes(res.data?.data || []))
            .catch(() => setAccessCodes([]));
    }, []);

    return {
        ...adminTable,
        categories,
        accessCodes,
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

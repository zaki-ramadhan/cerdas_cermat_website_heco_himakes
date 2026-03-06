import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "@/api/axios";
import { useAdminDataTable } from "@/hooks/useAdminDataTable";

export const useQuestionsData = () => {
    const { data: categoriesData } = useQuery({
        queryKey: ['admin_categories_simple'],
        queryFn: async () => {
            const res = await api.get("/admin/categories?simple=true");
            if (Array.isArray(res.data?.data)) return res.data.data;
            if (Array.isArray(res.data)) return res.data;
            return [];
        },
        staleTime: 10 * 60 * 1000,
    });

    const categories = categoriesData || [];

    const adminTable = useAdminDataTable({
        endpoint: "/admin/questions",
        subject: "Soal",
        defaultSort: { key: "newest", direction: "desc" },
        initialFilters: { category_id: "all" }
    });

    const filterStatus = adminTable.filters.category_id || 'all';

    return {
        ...adminTable,
        categories,
        filterStatus,
        setFilterStatus: (val) => adminTable.setFilters(prev => ({ ...prev, category_id: val }))
    };
};

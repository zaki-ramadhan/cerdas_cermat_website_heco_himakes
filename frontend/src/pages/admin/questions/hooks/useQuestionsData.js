import { useMemo } from "react";
import { useAdminDataTable } from "@/hooks/useAdminDataTable";
import { useAdminCategoriesOptions } from "@/hooks/useAdminReferenceData";

export const useQuestionsData = () => {
    const { categories } = useAdminCategoriesOptions();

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

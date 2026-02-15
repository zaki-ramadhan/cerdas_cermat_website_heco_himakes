import { useState, useEffect, useCallback } from "react";
import api from "@/api/axios";
import { useAdminDataTable } from "@/hooks/useAdminDataTable";

export const useQuestionsData = () => {
    const [categories, setCategories] = useState([]);

    const fetchCategories = useCallback(async () => {
        try {
            const res = await api.get("/admin/categories?simple=true");
            setCategories(res.data);
        } catch (err) {
            console.error(err);
        }
    }, []);

    useEffect(() => {
        fetchCategories();
    }, [fetchCategories]);

    const adminTable = useAdminDataTable({
        endpoint: "/admin/questions",
        subject: "Soal",
        defaultSort: { key: "newest", direction: "desc" },
        initialFilters: { category_id: "all" }
    });

    return {
        ...adminTable,
        categories,
        filterStatus: adminTable.filters.category_id,
        setFilterStatus: (val) => adminTable.setFilters({ category_id: val })
    };
};

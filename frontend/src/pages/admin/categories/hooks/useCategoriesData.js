import { useMemo } from "react";
import { useAdminDataTable } from "@/hooks/useAdminDataTable";

export const useCategoriesData = () => {
    const adminTable = useAdminDataTable({
        endpoint: "/admin/categories",
        subject: "Kategori",
        defaultSort: { key: "newest", direction: "desc" }
    });

    // Categories uses client-side pagination from a full list in some versions, 
    // but the base hook handles it generically.
    // Providing paginatedData alias for compatibility.
    const paginatedData = useMemo(() => {
        return adminTable.data;
    }, [adminTable.data]);

    return {
        ...adminTable,
        paginatedData
    };
};

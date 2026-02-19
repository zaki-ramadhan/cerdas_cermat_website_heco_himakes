import { useAdminDataTable } from "@/hooks/useAdminDataTable";

export const useCategoriesData = () => {
    return useAdminDataTable({
        endpoint: "/admin/categories",
        subject: "Kategori",
        defaultSort: { key: "newest", direction: "desc" }
    });
};

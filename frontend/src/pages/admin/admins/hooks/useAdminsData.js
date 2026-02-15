import { useMemo } from "react";
import { useAdminDataTable } from "@/hooks/useAdminDataTable";

export const useAdminsData = () => {
    const adminTable = useAdminDataTable({
        endpoint: "/admin/admins",
        subject: "Administrator",
        defaultSort: { key: "created_at", direction: "desc" }
    });

    const paginatedData = useMemo(() => adminTable.data, [adminTable.data]);
    const processedData = useMemo(() => adminTable.data, [adminTable.data]);

    return {
        ...adminTable,
        paginatedData,
        processedData,
        totalPages: Math.ceil(adminTable.totalServerItems / adminTable.itemsPerPage)
    };
};

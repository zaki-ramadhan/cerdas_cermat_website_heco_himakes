import { useAdminDataTable } from "@/hooks/useAdminDataTable";

/**
 * Hook untuk mengelola data Kode Akses menggunakan utilitas standar AdminDataTable.
 */
export const useAccessCodesData = () => {
    const adminTable = useAdminDataTable({
        endpoint: "/admin/access-codes",
        subject: "Kode Akses",
        defaultSort: { key: "newest", direction: "desc" },
        initialFilters: { status: "all" }
    });

    return {
        ...adminTable,
        // Mapping untuk konsistensi dengan komponen AccessCodes.jsx
        data: adminTable.data || [],
        processedData: adminTable.data || [],
        paginatedData: adminTable.data || [],
        filterStatus: adminTable.filters.status,
        setFilterStatus: (val) => adminTable.setFilters(prev => ({ ...prev, status: val })),
        
        // State loading tambahan yang diharapkan komponen (dummy agar tidak break)
        isFilterLoading: adminTable.loading,
        setIsFilterLoading: () => {},
        isSortLoading: adminTable.loading,
        setIsSortLoading: () => {},
        
        // Total pages dihitung manual jika backend belum support pagination penuh
        totalPages: Math.max(1, Math.ceil(adminTable.totalServerItems / adminTable.itemsPerPage))
    };
};

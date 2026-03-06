import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "@/api/axios";
import { useAdminDataTable } from "@/hooks/useAdminDataTable";

export const useQuestionsData = () => {
    // Memuat data kategori menggunakan TanStack Query
    const { data: categoriesData } = useQuery({
        queryKey: ['admin_categories_simple'],
        queryFn: async () => {
            const res = await api.get("/admin/categories?simple=true");
            // Backend Laravel dengan helper success() biasanya membungkus data di res.data.data
            // Kita handle kedua kemungkinan (array langsung atau dibungkus object 'data')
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

    // Menggabungkan filter kategori ke dalam filter admin table
    // Jika value-nya 'all', kita kirim string kosong ke API agar menampilkan semua
    const filterStatus = adminTable.filters.category_id || 'all';

    return {
        ...adminTable,
        categories,
        filterStatus,
        setFilterStatus: (val) => adminTable.setFilters(prev => ({ ...prev, category_id: val }))
    };
};

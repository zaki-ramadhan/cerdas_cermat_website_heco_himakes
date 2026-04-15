import { useQuery } from "@tanstack/react-query";
import api from "@/api/axios";

const TEN_MINUTES = 10 * 60 * 1000;

export const useAdminCategoriesOptions = () => {
    const query = useQuery({
        queryKey: ['admin_categories_simple'],
        queryFn: async () => {
            const res = await api.get("/admin/categories?simple=true");
            if (Array.isArray(res.data?.data)) return res.data.data;
            if (Array.isArray(res.data)) return res.data;
            return [];
        },
        staleTime: TEN_MINUTES,
    });

    return {
        ...query,
        categories: query.data || [],
    };
};

export const useAdminAccessCodeOptions = () => {
    const query = useQuery({
        queryKey: ['admin_access_codes_options'],
        queryFn: async () => {
            const res = await api.get('/admin/access-codes?per_page=200&sort_key=newest&sort_dir=desc&trash=false');
            return res.data?.data || [];
        },
        staleTime: TEN_MINUTES,
    });

    return {
        ...query,
        accessCodes: query.data || [],
    };
};

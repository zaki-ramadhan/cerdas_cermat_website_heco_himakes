import { useState, useCallback } from "react";
import { useOutletContext, useNavigate } from "react-router";
import { toast } from "react-toastify";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import api from "@/api/axios";
import { useAuth } from "@/context/AuthContext";
import { useAdminActions } from "@/hooks/useAdminActions";
import { useDashboardRealtime } from "./hooks/useDashboardRealtime";

export const useDashboardLogic = () => {
    const { askConfirmation, handleCopy, hasActiveTask } = useOutletContext();
    const { user } = useAuth();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [isProcessing, setIsProcessing] = useState(false);

    const { data: dashboardData, isLoading: loading, isFetching, isError, refetch, dataUpdatedAt: lastUpdated } = useQuery({
        queryKey: ['admin_dashboard'],
        queryFn: async () => {
            const [statsRes, studentsRes] = await Promise.all([
                api.get("/admin/stats"),
                api.get(`/admin/participants?page=1&per_page=5&status=all&sort_key=updated_at&sort_dir=desc&simple=true`)
            ]);
            return {
                stats: statsRes.data,
                data: studentsRes.data.data || []
            };
        },
        enabled: !!user,
        staleTime: 5 * 60 * 1000,
    });

    const stats = dashboardData?.stats || {
        total_participants: 0, active_exams: 0, completed_exams: 0,
        total_questions: 0, violation_count: 0, average_score: 0,
        total_admins: 0, total_logs: 0, recent_logs: []
    };
    const data = dashboardData?.data || [];

    const fetchData = useCallback((isManual = false) => {
        if (isManual) {
            queryClient.invalidateQueries({ queryKey: ['admin_dashboard'] });
        } else {
            refetch();
        }
    }, [queryClient, refetch]);

    useState(() => {
        const handler = (e) => {
            fetchData(e.detail?.manual || false);
        };
        window.addEventListener('REFRESH_ADMIN_DASHBOARD', handler);
        return () => window.removeEventListener('REFRESH_ADMIN_DASHBOARD', handler);
    }, [fetchData]);

    useDashboardRealtime(
        (newStats) => queryClient.setQueryData(['admin_dashboard'], (old) => ({ ...old, stats: newStats })),
        (newData) => queryClient.setQueryData(['admin_dashboard'], (old) => ({ ...old, data: newData })),
        setIsProcessing
    );

    const { deleteItem: handleDeleteParticipant } = useAdminActions(() => fetchData(false));

    const handleSendResults = () => {
        askConfirmation(
            async () => {
                setIsProcessing(true);
                const loadToast = toast.loading("Sedang mendaftarkan antrean pengiriman...");
                try {
                    await api.post("/admin/participants/send-results");
                    toast.update(loadToast, {
                        render: "Antrean berhasil dibuat! Proses pengiriman berjalan di latar belakang.",
                        type: "success", isLoading: false, autoClose: 3000
                    });
                } catch (err) {
                    toast.update(loadToast, {
                        render: err.response?.data?.message || "Gagal mengirim hasil.",
                        type: "error", isLoading: false, autoClose: 3000
                    });
                    setIsProcessing(false);
                }
            },
            {
                title: "Kirim Hasil Ujian?",
                message: <>Hasil ujian akan dikirimkan ke <span className="font-semibold text-zinc-900">peserta yang status pengirimannya masih tertunda atau perlu dikirim ulang</span> secara bertahap.</>,
                type: "info",
                confirmText: "Ya, Kirim Sekarang",
            }
        );
    };

    const handleExportCSV = async () => {
        setIsProcessing(true);
        try {
            toast.info("Menyiapkan data...");
            const res = await api.get("/admin/participants/export", {
                responseType: "blob",
                headers: { Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", `Data_Peserta_${new Date().toISOString().split("T")[0]}.xlsx`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
            toast.success("Data berhasil diekspor.");
        } catch (err) {
            toast.error("Gagal mengekspor data.");
        } finally {
            setIsProcessing(false);
        }
    };

    return {
        user, navigate, stats, data, loading, isFetching, isError, isProcessing,
        fetchData, handleSendResults, handleExportCSV, handleCopy,
        hasActiveTask, handleDeleteParticipant, lastUpdated: new Date(lastUpdated),
        isInitialized: !!dashboardData
    };
};

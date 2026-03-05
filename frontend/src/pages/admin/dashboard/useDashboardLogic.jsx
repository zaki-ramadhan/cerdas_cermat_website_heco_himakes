import { useState, useEffect, useCallback, useRef } from "react";
import { useOutletContext, useNavigate } from "react-router";
import { toast } from "react-toastify";
import api from "@/api/axios";
import { useAuth } from "@/context/AuthContext";
import { useAdminActions } from "@/hooks/useAdminActions";
import { useDashboardRealtime } from "./hooks/useDashboardRealtime";

export const useDashboardLogic = () => {
	const { askConfirmation, handleCopy, hasActiveTask } = useOutletContext();
	const { user } = useAuth();
	const navigate = useNavigate();

	const [stats, setStats] = useState(() => {
		const cached = sessionStorage.getItem('admin_dashboard_cache');
		try {
            return cached ? JSON.parse(cached).stats : {
                total_participants: 0, active_exams: 0, completed_exams: 0,
                total_questions: 0, violation_count: 0, average_score: 0,
                total_admins: 0, total_logs: 0, recent_logs: []
            };
        } catch { return null; }
	});

	const [data, setData] = useState(() => {
		const cached = sessionStorage.getItem('admin_dashboard_cache');
		try { return cached ? JSON.parse(cached).data : []; } catch { return []; }
	});

	const [loading, setLoading] = useState(() => !sessionStorage.getItem('admin_dashboard_cache'));
	const [isProcessing, setIsProcessing] = useState(false);
	const [isError, setIsError] = useState(false);
	const [lastUpdated, setLastUpdated] = useState(new Date());

    const isInitializedRef = useRef(!!sessionStorage.getItem('admin_dashboard_cache'));
	const isFetching = useRef(false);

	const fetchData = useCallback(
		async (isManual = false, isAuto = false, isSilent = false) => {
			if (!user || (isFetching.current && !isSilent && !isManual)) return;
			isFetching.current = true;

			if (!isInitializedRef.current && !isAuto && !isSilent && data.length === 0) setLoading(true);
			if (isManual) setLoading(true);

			setIsError(false);
			try {
				const [statsRes, studentsRes] = await Promise.allSettled([
					api.get("/admin/stats" + (isManual ? "?refresh=true" : "")),
					api.get(`/admin/participants?page=1&per_page=5&status=all&sort_key=updated_at&sort_dir=desc&simple=true` + (isManual ? "&refresh=true" : "")),
				]);

				if (statsRes.status === "fulfilled") setStats(statsRes.value.data);
				if (studentsRes.status === "fulfilled") setData(studentsRes.value.data.data || []);

				if (statsRes.status === "rejected" && studentsRes.status === "rejected") {
					setIsError(true);
					if (!isAuto && !isSilent) toast.error("Gagal memuat ringkasan data.");
				} else {
					if (!isSilent) setLastUpdated(new Date());
					sessionStorage.setItem('admin_dashboard_cache', JSON.stringify({
                        stats: statsRes.status === "fulfilled" ? statsRes.value.data : stats,
                        data: studentsRes.status === "fulfilled" ? (studentsRes.value.data.data || []) : data
                    }));
				}
				isInitializedRef.current = true;
			} catch (err) {
				setIsError(true);
                if (!isAuto && !isSilent) toast.error("Terjadi kendala koneksi.");
			} finally {
				if (!isAuto && !isSilent) setLoading(false);
				isFetching.current = false;
			}
		},
		[user, stats, data]
	);

	useEffect(() => {
		isInitializedRef.current && sessionStorage.getItem('admin_dashboard_cache') ? fetchData(false, false, true) : fetchData();
    }, [fetchData]);

    useDashboardRealtime(setStats, setData, setIsProcessing);

	const { deleteItem: handleDeleteParticipant } = useAdminActions(() => fetchData(false, false, true));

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
				message: <>Hasil ujian akan dikirimkan ke <span className="font-semibold text-zinc-900">email seluruh peserta</span> secara bertahap.</>,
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
        user, navigate, stats, data, loading, isError, isProcessing,
        fetchData, handleSendResults, handleExportCSV, handleCopy,
        hasActiveTask, handleDeleteParticipant, lastUpdated,
        isInitialized: isInitializedRef.current
    };
};

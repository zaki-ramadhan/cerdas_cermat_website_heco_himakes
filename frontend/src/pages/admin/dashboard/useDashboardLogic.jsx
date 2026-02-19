import { useState, useEffect, useCallback, useRef } from "react";
import { useOutletContext, useNavigate } from "react-router";
import { toast } from "react-toastify";
import api from "@/api/axios";
import echo from "@/api/echo";
import { useAuth } from "@/context/AuthContext";
import { useAdminActions } from "@/hooks/useAdminActions";

export const useDashboardLogic = () => {
	const { askConfirmation, handleCopy, hasActiveTask } = useOutletContext();
	const { user } = useAuth();
	const navigate = useNavigate();

	const [stats, setStats] = useState(() => {
		const cached = sessionStorage.getItem('admin_dashboard_cache');
		if (cached) {
			try { return JSON.parse(cached).stats; } catch(e) { return null; }
		}
		return {
			total_participants: 0,
			active_exams: 0,
			completed_exams: 0,
			total_questions: 0,
			violation_count: 0,
			average_score: 0,
			total_admins: 0,
			total_logs: 0,
			recent_logs: [],
		};
	});

	const [data, setData] = useState(() => {
		const cached = sessionStorage.getItem('admin_dashboard_cache');
		if (cached) {
			try { return JSON.parse(cached).data; } catch(e) { return []; }
		}
		return [];
	});

	const [loading, setLoading] = useState(() => !sessionStorage.getItem('admin_dashboard_cache'));
	const [isError, setIsError] = useState(false);
	const [lastUpdated, setLastUpdated] = useState(new Date());
	const isInitializedRef = useRef(!!sessionStorage.getItem('admin_dashboard_cache'));
	const isFetching = useRef(false);

	const fetchData = useCallback(
		async (isManual = false, isAuto = false, isSilent = false) => {
			if (!user) return;
			if (isFetching.current && !isSilent && !isManual) return;
			isFetching.current = true;

			const cacheKey = 'admin_dashboard_cache';
			if (!isInitializedRef.current && !isAuto && !isSilent && data.length === 0) {
				setLoading(true);
			}

			if (isManual) setLoading(true);

			setIsError(false);
			try {
				const [statsRes, studentsRes] = await Promise.allSettled([
					api.get("/admin/stats" + (isManual ? "?refresh=true" : "")),
					api.get(`/admin/participants?page=1&per_page=5&status=all&sort_key=updated_at&sort_dir=desc&simple=true` + (isManual ? "&refresh=true" : "")),
				]);

				let anySuccess = false;
				let currentStats = stats;
				let currentData = data;

				if (statsRes.status === "fulfilled") {
					setStats(statsRes.value.data);
					currentStats = statsRes.value.data;
					anySuccess = true;
				}

				if (studentsRes.value && studentsRes.status === "fulfilled") {
					const resultData = studentsRes.value.data.data || [];
					setData(resultData);
					currentData = resultData;
					anySuccess = true;
				}

				if (!anySuccess) {
					setIsError(true);
					if (!isAuto && !isSilent) toast.error("Gagal memuat ringkasan data.");
				} else {
					if (!isSilent) setLastUpdated(new Date());
					sessionStorage.setItem(cacheKey, JSON.stringify({ stats: currentStats, data: currentData }));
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
		if (isInitializedRef.current && sessionStorage.getItem('admin_dashboard_cache')) {
            fetchData(false, false, true);
        } else {
            fetchData();
        }

        const channel = echo.private('dashboard-stats')
            .listen('.stats.updated', (event) => {
                setStats(event.stats);
                setLastUpdated(new Date());
                
                const cached = sessionStorage.getItem('admin_dashboard_cache');
                if (cached) {
                    const parsed = JSON.parse(cached);
                    sessionStorage.setItem('admin_dashboard_cache', JSON.stringify({
                        ...parsed,
                        stats: event.stats
                    }));
                }
            })
            .listen('.participant.finished', (event) => {
                setData(prev => {
                    const exists = prev.find(p => p.id === event.participant.id);
                    if (exists) return prev.map(p => p.id === event.participant.id ? event.participant : p);
                    
                    const newList = [event.participant, ...prev].slice(0, 5);
                    const cached = sessionStorage.getItem('admin_dashboard_cache');
                    if (cached) {
                        const parsed = JSON.parse(cached);
                        sessionStorage.setItem('admin_dashboard_cache', JSON.stringify({
                            ...parsed,
                            data: newList
                        }));
                    }
                    return newList;
                });
            });

        return () => {
            channel.stopListening('.stats.updated');
            channel.stopListening('.participant.finished');
            echo.leaveChannel('dashboard-stats');
        };
	}, [fetchData]);

	const { deleteItem: handleDeleteParticipant } = useAdminActions(() => fetchData(false, false, true));

	const handleSendResults = () => {
		askConfirmation(
			async () => {
				try {
					await api.post("/admin/participants/send-results");
					toast.success("Proses pengiriman dimulai!");
				} catch (err) {
					toast.error(err.response?.data?.message || "Gagal mengirim hasil.");
				}
			},
			{
				title: "Kirim Hasil Ujian?",
				message: <>Hasil ujian akan dikirimkan ke <span className="font-semibold text-zinc-900">email seluruh peserta</span>. Pastikan data sudah benar.</>,
				type: "info",
				confirmText: "Ya, Kirim Sekarang",
			}
		);
	};

	const handleExportCSV = async () => {
		try {
			toast.info("Menyiapkan data...");
			const res = await api.get("/admin/participants/export", {
				responseType: "blob",
				headers: { Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
			});
			const url = window.URL.createObjectURL(new Blob([res.data]));
			const link = document.createElement("a");
			link.href = url;
			link.setAttribute("download", `Data_Peserta_${new Date().toISOString().split("T")[0]}.xlsx`);
			document.body.appendChild(link);
			link.click();
			document.body.removeChild(link);
			window.URL.revokeObjectURL(url);
			toast.success("Data diekspor.");
		} catch (err) {
			toast.error("Gagal mengekspor data.");
		}
	};

	return {
		user, navigate, stats, data, loading, isError,
		fetchData,
		handleSendResults, handleExportCSV, handleCopy,
		hasActiveTask, handleDeleteParticipant, lastUpdated,
		isInitialized: isInitializedRef.current
	};
};

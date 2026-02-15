import { useState, useEffect, useCallback, useRef } from "react";
import { useOutletContext, useNavigate } from "react-router";
import { toast } from "react-toastify";
import api from "@/api/axios";
import { useAuth } from "@/context/AuthContext";
import { useAdminActions } from "@/hooks/useAdminActions";
import { useAutoRefresh } from "@/hooks/useAutoRefresh";

export const useDashboardLogic = () => {
	const {
		askConfirmation,
		handleCopy,
		showProcessInfo,
		hasActiveTask,
	} = useOutletContext();
	const { user } = useAuth();
	const navigate = useNavigate();

	const [stats, setStats] = useState({
		total_participants: 0,
		active_exams: 0,
		completed_exams: 0,
		total_questions: 0,
		violation_count: 0,
		average_score: 0,
		total_admins: 0,
		total_logs: 0,
		recent_logs: [],
	});
	const [data, setData] = useState([]);
	const [loading, setLoading] = useState(true);
	const [isError, setIsError] = useState(false);
	const [showScrollTop, setShowScrollTop] = useState(false);
	const [lastUpdated, setLastUpdated] = useState(new Date());
	const isInitializedRef = useRef(false);
	const isFetching = useRef(false);

	const fetchData = useCallback(
		async (
			isManual = false,
			isAuto = false,
			isSilent = false,
		) => {
			if (!user) return;
			if (isFetching.current && !isSilent) return;
			isFetching.current = true;

			if (!isAuto && !isSilent) {
				setLoading(true);
			}

			setIsError(false);
			try {
				const [statsRes, studentsRes] = await Promise.allSettled([
					api.get("/admin/stats"),
					api.get(`/admin/participants?page=1&per_page=5&status=all&sort_key=updated_at&sort_dir=desc&simple=true`),
				]);

				let anySuccess = false;

				if (statsRes.status === "fulfilled") {
					setStats(statsRes.value.data);
					anySuccess = true;
				}

				if (studentsRes.status === "fulfilled") {
					setData(studentsRes.value.data.data || []);
					anySuccess = true;
				}

				if (!anySuccess) {
					setIsError(true);
					if (!isAuto && !isSilent) {
						toast.error("Gagal memuat ringkasan data. Silakan coba segarkan halaman.");
					}
				} else {
					if (!isSilent) setLastUpdated(new Date());
				}

				isInitializedRef.current = true;
			} catch (err) {
				setIsError(true);
				if (!isAuto && !isSilent) {
					toast.error("Terjadi kendala saat menghubungkan ke server.");
				}
			} finally {
				if (!isAuto && !isSilent) {
					setLoading(false);
				}
				isFetching.current = false;
			}
		},
		[user],
	);

	useEffect(() => {
		if (isInitializedRef.current) return;
		const timer = setTimeout(() => { fetchData(); }, 100);
		return () => clearTimeout(timer);
	}, [fetchData]);

	useEffect(() => {
		const handleScroll = () => {
			const scrollContainer = document.querySelector("main");
			if (scrollContainer) {
				setShowScrollTop(scrollContainer.scrollTop > 400);
			}
		};
		const scrollContainer = document.querySelector("main");
		if (scrollContainer) {
			scrollContainer.addEventListener("scroll", handleScroll);
		}
		return () => scrollContainer?.removeEventListener("scroll", handleScroll);
	}, []);

	const scrollToTop = () => {
		const scrollContainer = document.querySelector("main");
		if (scrollContainer) {
			scrollContainer.scrollTo({ top: 0, behavior: "smooth" });
		}
	};

	const { isAutoRefresh, countdown, toggleAutoRefresh } = useAutoRefresh(() => fetchData(false, true));

	const { deleteItem: handleDeleteParticipant } = useAdminActions(() => fetchData(false, false, true));

	const handleSendResults = () => {
		askConfirmation(
			async () => {
				try {
					await api.post("/admin/participants/send-results");
					toast.success("Proses pengiriman dimulai! Laporan dikirim di latar belakang.");
				} catch (err) {
					toast.error(err.response?.data?.message || "Gagal mengirim hasil.");
				}
			},
			{
				title: "Kirim Hasil Ujian?",
				message: (
					<>Hasil ujian dan sertifikat akan dikirimkan ke <span className="font-semibold text-zinc-900">email seluruh peserta</span> yang lolos verifikasi. Pastikan <span className="font-semibold text-blue-600">data nilai dan ranking</span> sudah benar sebelum melanjutkan.</>
				),
				type: "info",
				confirmText: "Ya, Kirim Sekarang",
			}
		);
	};

	const handleExportCSV = async () => {
		try {
			toast.info("Sedang menyiapkan data...");
			const response = await api.get("/admin/participants/export", {
				responseType: "blob",
				headers: { Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
			});

			if (response.data.type === "application/json") {
				const text = await response.data.text();
				const errorData = JSON.parse(text);
				throw new Error(errorData.message || "Gagal mengekspor data");
			}

			const url = window.URL.createObjectURL(new Blob([response.data]));
			const link = document.createElement("a");
			link.href = url;
			link.setAttribute("download", `Data_Peserta_HECO_by_Himakes_${new Date().toISOString().split("T")[0]}.xlsx`);
			document.body.appendChild(link);
			link.click();
			setTimeout(() => {
				document.body.removeChild(link);
				window.URL.revokeObjectURL(url);
			}, 100);
			toast.success("Data berhasil diekspor.");
		} catch (err) {
			console.error("Export error:", err);
			toast.error(err.message || "Gagal mengekspor data peserta.");
		}
	};

	return {
		user,
		navigate,
		stats,
		data,
		loading,
		isError,
		showScrollTop,
		isAutoRefresh,
		countdown,
		toggleAutoRefresh,
		fetchData,
		handleSendResults,
		handleExportCSV,
		scrollToTop,
		handleCopy,
		hasActiveTask,
		handleDeleteParticipant,
		lastUpdated,
		isInitialized: isInitializedRef.current
	};
};
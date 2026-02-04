import React, { useState, useEffect, useCallback, useRef } from "react";
import { useOutletContext, useLocation } from "react-router";
import {
	RefreshCw,
	Search,
	ChevronDown,
	Filter,
	Check,
	SortAsc,
	X,
	Radio,
	Video,
	Send,
	Trash2,
	CheckSquare,
	Loader2,
	FileDown,
} from "lucide-react";
import { toast } from "react-toastify";
import { motion, AnimatePresence } from "framer-motion";

import api from "@/api/axios";
import { cn } from "@/utils/utils";
import { useAdminActions } from "@/hooks/useAdminActions";
import { useAutoRefresh } from "@/hooks/useAutoRefresh";
import { Button, Tooltip } from "@/components/ui";
import AdminTable from "@/components/admin/AdminTable";
import DetailModal from "@/components/admin/DetailModal";
import Pagination from "@/components/admin/Pagination";

const Results = () => {
	const {
		user,
		askConfirmation,
		hasActiveTask,
		checkQueueStatus,
	} = useOutletContext();
	const location = useLocation();

	// -- STATES --
	const [data, setData] = useState([]);
	// ... (rest of states)
	const [totalServerItems, setTotalServerItems] =
		useState(0);
	const [loading, setLoading] = useState(true);
	const [isError, setIsError] = useState(false);

	const [searchTerm, setSearchTerm] = useState("");
	const [debouncedSearch, setDebouncedSearch] =
		useState("");
	const [filterStatus, setFilterStatus] =
		useState("all");
	const [sortConfig, setSortConfig] = useState({
		key: "newest",
		direction: "desc",
	});

	const [currentPage, setCurrentPage] = useState(1);
	const [itemsPerPage, setItemsPerPage] = useState(
		window.innerWidth < 768
			? 5
			: 10,
	);

	const [selectedItem, setSelectedItem] =
		useState(null);
	const [isDetailModalOpen, setIsDetailModalOpen] =
		useState(false);
	const [isDetailLoading, setIsDetailLoading] =
		useState(false);
	const [selectedIds, setSelectedIds] = useState([]);
	const [isBulkMode, setIsBulkMode] = useState(false);
	const isInitializedRef = useRef(false);
	const abortControllerRef = useRef(null);

	const filterRef = useRef(null);
	const sortRef = useRef(null);
	const [isFilterOpen, setIsFilterOpen] =
		useState(false);
	const [isSortOpen, setIsSortOpen] = useState(false);
	const [isSortLoading, setIsSortLoading] =
		useState(false);
	const [isFilterLoading, setIsFilterLoading] =
		useState(false);
	const pendingIndicatorRef = useRef(null);

	// -- LOGIC: DEBOUNCE --
	useEffect(() => {
		const handler = setTimeout(
			() =>
				setDebouncedSearch(
					searchTerm,
				),
			500,
		);
		return () =>
			clearTimeout(
				handler,
			);
	}, [searchTerm]);

	// -- LOGIC: FETCH DATA --
	const fetchData = useCallback(
		async (
			isManual = false,
			isAuto = false,
		) => {
			if (
				!localStorage.getItem(
					"token",
				)
			)
				return;
			if (
				abortControllerRef.current
			) {
				abortControllerRef.current.abort();
			}
			abortControllerRef.current =
				new AbortController();
			const signal =
				abortControllerRef
					.current
					.signal;

			const toastId =
				"results-fetch";
			const subject =
				"Hasil Ujian";
			const pendingIndicator =
				pendingIndicatorRef.current;

			// Munculkan loading toast jika manual refresh ATAU loading awal (bukan auto-refresh)
			if (
				isManual ||
				(!isInitializedRef.current &&
					!isAuto)
			) {
				toast.loading(
					`Memuat ${subject}...`,
					{
						toastId,
					},
				);
			}

			if (
				isManual ||
				!isAuto
			)
				setLoading(
					true,
				);

			if (
				pendingIndicator ===
				"sort"
			) {
				setIsFilterLoading(
					false,
				);
			} else if (
				pendingIndicator ===
				"filter"
			) {
				setIsSortLoading(
					false,
				);
			} else {
				setIsSortLoading(
					false,
				);
				setIsFilterLoading(
					false,
				);
			}
			setIsError(
				false,
			);
			try {
				const sortDir =
					sortConfig.direction;
				const sortKey =
					sortConfig.key;

				const res =
					await api.get(
						`/admin/exam-results?page=${currentPage}&per_page=${itemsPerPage}&search=${debouncedSearch}&status=${filterStatus}&sort_key=${sortKey}&sort_dir=${sortDir}`,
						{
							signal,
						},
					);
				setData(
					res
						.data
						.data,
				);
				setTotalServerItems(
					res
						.data
						.total,
				);
				setLoading(
					false,
				); // Skeleton OFF

				if (
					isManual ||
					(!isInitializedRef.current &&
						!isAuto)
				) {
					toast.update(
						toastId,
						{
							render: `${subject} berhasil dimuat.`,
							type: "success",
							isLoading: false,
							autoClose: 2000,
						},
					);
				}
				isInitializedRef.current = true;
			} catch (err) {
				if (
					err.name ===
						"CanceledError" ||
					err.code ===
						"ERR_CANCELED"
				) {
					return;
				}
				setLoading(
					false,
				);
				setIsError(
					true,
				);
				const errorMsg = `Gagal memuat ${subject}.`;
				if (
					isManual ||
					(!isInitializedRef.current &&
						!isAuto)
				) {
					toast.update(
						toastId,
						{
							render: errorMsg,
							type: "error",
							isLoading: false,
							autoClose: 3000,
						},
					);
				} else {
					toast.error(
						errorMsg,
						{
							toastId,
						},
					);
				}
			} finally {
				if (
					pendingIndicator ===
					"sort"
				)
					setIsSortLoading(
						false,
					);
				if (
					pendingIndicator ===
					"filter"
				)
					setIsFilterLoading(
						false,
					);
				pendingIndicatorRef.current =
					null;
				abortControllerRef.current =
					null;
			}
		},
		[
			currentPage,
			itemsPerPage,
			debouncedSearch,
			filterStatus,
			sortConfig,
		],
	);

	useEffect(() => {
		fetchData();
		return () => {
			if (
				abortControllerRef.current
			) {
				abortControllerRef.current.abort();
			}
		};
	}, [fetchData]);

	const {
		isAutoRefresh,
		countdown,
		toggleAutoRefresh,
	} = useAutoRefresh(() => fetchData(false, true));
	const { deleteItem } = useAdminActions(fetchData);

	const handleLocalUpdate = useCallback((id) => {
		setData((prev) =>
			prev.filter(
				(
					item,
				) =>
					item.id !==
					id,
			),
		);
	}, []);

	const handleSelectAll = async (
		currentPageIds,
		shouldSelect,
	) => {
		if (shouldSelect) {
			const loadToast =
				toast.loading(
					"Memilih seluruh data dari server...",
				);
			try {
				const res =
					await api.get(
						`/admin/all-ids?target=results&search=${debouncedSearch}&status=${filterStatus}`,
					);
				setSelectedIds(
					res.data,
				);
				toast.update(
					loadToast,
					{
						render: `${res.data.length} hasil terpilih`,
						type: "success",
						isLoading: false,
						autoClose: 2000,
					},
				);
			} catch (err) {
				toast.update(
					loadToast,
					{
						render: "Gagal memilih seluruh data",
						type: "error",
						isLoading: false,
						autoClose: 3000,
					},
				);
			}
		} else {
			setSelectedIds(
				[],
			);
		}
	};

	const handleDelete = (id) => {
		const item = data.find(
			(
				d,
			) =>
				d.id ===
				id,
		);
		const name =
			item
				?.user
				?.name ||
			"peserta";
		askConfirmation(
			async () => {
				await deleteItem(
					"results",
					id,
					handleLocalUpdate,
				);
			},
			{
				title: "Hapus Hasil Ujian?",
				message: (
					<>
						Tindakan
						ini
						akan{" "}
						<strong>
							menghapus
							permanen
						</strong>{" "}
						riwayat
						nilai
						dan
						jawaban
						milik{" "}
						<strong>
							{
								name
							}
						</strong>

						.
						Data
						ini{" "}
						<strong>
							tidak
							dapat
							dipulihkan
						</strong>

						.
						Peserta
						dapat
						memulai
						ujian
						baru
						jika
						akses
						masih
						dibuka.
					</>
				),
				confirmText: "Ya, Hapus Hasil",
				type: "danger",
			},
		);
	};

	const openDetail = useCallback(async (item) => {
		setSelectedItem(item);
		setIsDetailModalOpen(true);

		try {
			if (
				!item.proctoring_logs
			) {
				setIsDetailLoading(
					true,
				);
				const res =
					await api.get(
						`/admin/exam-results/${item.id}`,
					);
				setSelectedItem(
					(
						prev,
					) => ({
						...res.data,
						violations_count:
							prev?.violations_count ??
							res
								.data
								.violations_count,
					}),
				);
			}
		} catch (err) {
			toast.error(
				"Gagal memuat detail hasil ujian.",
			);
		} finally {
			setIsDetailLoading(
				false,
			);
		}
	}, []);

	const handleBulkDelete = () => {
		if (
			selectedIds.length ===
			0
		)
			return;

		askConfirmation(
			async () => {
				const loadToast =
					toast.loading(
						`Sedang menghapus ${selectedIds.length} data hasil pengerjaan...`,
					);
				try {
					const userIds =
						data
							.filter(
								(
									d,
								) =>
									selectedIds.includes(
										d.id,
									),
							)
							.map(
								(
									d,
								) =>
									d.user_id,
							);
					await api.post(
						"/admin/bulk-action",
						{
							type: "reset",
							target: "participants",
							ids: userIds,
						},
					);
					toast.update(
						loadToast,
						{
							render: `Berhasil menghapus ${selectedIds.length} data hasil ujian.`,
							type: "success",
							isLoading: false,
							autoClose: 3000,
						},
					);
					setSelectedIds(
						[],
					);
					setIsBulkMode(
						false,
					);
					fetchData();
				} catch (err) {
					toast.update(
						loadToast,
						{
							render: "Gagal menghapus data masal.",
							type: "error",
							isLoading: false,
							autoClose: 3000,
						},
					);
				}
			},
			{
				title: `Hapus ${selectedIds.length} Hasil Sekaligus?`,
				message: (
					<>
						Anda
						akan{" "}
						<strong>
							menghapus
							massal
						</strong>{" "}
						data
						nilai
						pengerjaan
						terpilih.
						Seluruh
						skor
						dan
						catatan
						ujian
						mereka
						akan{" "}
						<strong>
							hilang
							permanen
						</strong>{" "}
						dari
						database.
					</>
				),
				confirmText: "Ya, Hapus Semua",
				type: "danger",
			},
		);
	};

	const handleExport = async () => {
		const toastId =
			toast.loading(
				"Menyiapkan laporan hasil ujian...",
			);
		try {
			const response =
				await api.get(
					"/admin/exam-results/export",
					{
						responseType: "blob",
					},
				);

			// Create blob link to download
			const url =
				window.URL.createObjectURL(
					new Blob(
						[
							response.data,
						],
					),
				);
			const link =
				document.createElement(
					"a",
				);
			link.href =
				url;
			const contentDisposition =
				response
					.headers[
					"content-disposition"
				];
			let fileName =
				"Hasil_Ujian_Peserta.xlsx";
			if (
				contentDisposition
			) {
				const fileNameMatch =
					contentDisposition.match(
						/filename="?([^"]+)"?/,
					);
				if (
					fileNameMatch &&
					fileNameMatch.length ===
						2
				)
					fileName =
						fileNameMatch[1];
			}
			link.setAttribute(
				"download",
				fileName,
			);
			document.body.appendChild(
				link,
			);
			link.click();
			link.remove();

			toast.update(
				toastId,
				{
					render: "Laporan berhasil diunduh.",
					type: "success",
					isLoading: false,
					autoClose: 3000,
				},
			);
		} catch (err) {
			console.error(
				err,
			);
			toast.update(
				toastId,
				{
					render: "Gagal mengunduh laporan.",
					type: "error",
					isLoading: false,
					autoClose: 3000,
				},
			);
		}
	};

	useEffect(() => {
		const params =
			new URLSearchParams(
				location.search,
			);
		const status =
			params.get(
				"status",
			);
		if (status)
			setFilterStatus(
				status,
			);
	}, [location.search]);

	useEffect(() => {
		const handleClick = (e) => {
			if (
				filterRef.current &&
				!filterRef.current.contains(
					e.target,
				)
			)
				setIsFilterOpen(
					false,
				);
			if (
				sortRef.current &&
				!sortRef.current.contains(
					e.target,
				)
			)
				setIsSortOpen(
					false,
				);
		};
		document.addEventListener(
			"mousedown",
			handleClick,
		);
		return () =>
			document.removeEventListener(
				"mousedown",
				handleClick,
			);
	}, []);

	// Reset pilihan jika filter/pencarian berubah untuk menghindari salah aksi pada data yang tersembunyi
	useEffect(() => {
		if (
			selectedIds.length >
			0
		) {
			setSelectedIds(
				[],
			);
		}
	}, [
		filterStatus,
		debouncedSearch,
		sortConfig.key,
		sortConfig.direction,
	]);

	useEffect(() => {
		setCurrentPage(1);
	}, [
		filterStatus,
		debouncedSearch,
		sortConfig.key,
		sortConfig.direction,
	]);

	const handleSendResults = () => {
		askConfirmation(
			async () => {
				const toastId =
					toast.loading(
						"Memulai proses pengiriman...",
					);
				try {
					await api.post(
						"/admin/participants/send-results",
					);
					checkQueueStatus?.(); // Trigger immediate update of queue status

					toast.update(
						toastId,
						{
							render: (
								<div className="text-left text-sm font-medium">
									Proses
									pengiriman
									dimulai!
									<br />
									Laporan
									dikirim
									di
									latar
									belakang.
								</div>
							),
							type: "success",
							isLoading: false,
							autoClose: 5000,
						},
					);
				} catch (err) {
					toast.update(
						toastId,
						{
							render:
								err
									.response
									?.data
									?.message ||
								"Gagal mengirim hasil.",
							type: "error",
							isLoading: false,
							autoClose: 5000,
						},
					);
				}
			},
			{
				title: "Kirim Hasil & Sertifikat?",
				message: (
					<>
						Laporan
						hasil
						dan
						sertifikat
						akan
						dikirimkan
						ke{" "}
						<strong>
							seluruh
							email
							peserta
						</strong>

						.
						Pastikan
						data
						ranking
						dan
						skor
						sudah{" "}
						<strong>
							final
							dan
							akurat
						</strong>{" "}
						karena
						email
						yang
						sudah
						terkirim
						tidak
						dapat
						ditarik
						kembali.
					</>
				),
				type: "info",
				confirmText: "Ya, Kirim Sekarang",
			},
		);
	};

	const filterOptions = [
		{
			value: "all",
			label: "Semua Hasil",
		},
		{
			value: "clean",
			label: "Lulus Verifikasi",
		},
		{
			value: "violation",
			label: "Pernah Melanggar",
		},
	];

	const sortOptions = [
		{
			v: "newest",
			l: "Data Terbaru",
			d: "desc",
		},
		{
			v: "oldest",
			l: "Data Terlama",
			d: "asc",
		},
		{
			v: "score",
			l: "Skor Tertinggi",
			d: "desc",
		},
		{
			v: "score",
			l: "Skor Terendah",
			d: "asc",
		},
		{
			v: "duration",
			l: "Durasi Tercepat",
			d: "asc",
		},
		{
			v: "duration",
			l: "Durasi Terlama",
			d: "desc",
		},
		{
			v: "name",
			l: "Nama A-Z",
			d: "asc",
		},
		{
			v: "name",
			l: "Nama Z-A",
			d: "desc",
		},
	];

	return (
		<div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500">
			<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
				<div>
					<h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">
						Hasil
						Ujian
					</h1>
					<p className="text-sm text-zinc-500 mt-1 font-medium">
						Rekapitulasi
						nilai
						dan
						performa
						peserta
						ujian
					</p>
				</div>
				<div className="flex items-center flex-wrap gap-3">
					<Tooltip
						content={
							isAutoRefresh
								? "Matikan Live Update"
								: "Aktifkan Live Update"
						}
						side="bottom"
						disabled={
							loading
						}
					>
						<button
							onClick={
								toggleAutoRefresh
							}
							disabled={
								loading
							}
							className={cn(
								"flex items-center gap-2 px-3 h-10 rounded-lg text-xs font-bold transition-all border shadow-sm enabled:active:scale-95 disabled:opacity-50 disabled:cursor-wait",
								isAutoRefresh
									? "bg-red-600 text-white border-red-600"
									: "bg-white text-zinc-400 border-zinc-200 hover:text-zinc-600",
								!loading &&
									"cursor-pointer",
							)}
						>
							{isAutoRefresh ? (
								<>
									<Radio
										size={
											16
										}
										className="animate-pulse"
									/>
									<span className="whitespace-nowrap">
										LIVE
										NOW
										(
										{
											countdown
										}
										s)
									</span>
								</>
							) : (
								<>
									<Video
										size={
											16
										}
									/>
									<span className="whitespace-nowrap">
										WATCH
										LIVE
									</span>
								</>
							)}
						</button>
					</Tooltip>
					<Tooltip
						content="Refresh Data"
						side="bottom"
						disabled={
							loading
						}
					>
						<Button
							variant="secondary"
							onClick={() =>
								fetchData(
									true,
								)
							}
							disabled={
								loading
							}
							className="h-10 w-10 p-0 bg-white border border-zinc-200 enabled:hover:bg-zinc-50 shadow-sm enabled:active:scale-95 disabled:cursor-wait"
						>
							<RefreshCw
								size={
									18
								}
								className={cn(
									"transition-all",
									loading &&
										"animate-spin",
								)}
							/>
						</Button>
					</Tooltip>
					<Tooltip
						content="Ekspor Hasil Ujian ke Excel"
						side="bottom"
						disabled={
							loading
						}
					>
						<button
							disabled={
								loading
							}
							onClick={
								handleExport
							}
							className="h-10 w-10 flex items-center justify-center rounded-lg transition-all bg-emerald-600 text-white border border-emerald-600 shadow-sm enabled:cursor-pointer enabled:active:scale-90 enabled:hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-wait"
						>
							<FileDown
								size={
									18
								}
							/>
						</button>
					</Tooltip>
					<Tooltip
						content={
							hasActiveTask
								? "Proses pengiriman sedang berjalan..."
								: "Kirim Hasil ke Email Peserta"
						}
						side="bottom"
						disabled={
							hasActiveTask ||
							loading
						}
					>
						<button
							onClick={
								handleSendResults
							}
							disabled={
								hasActiveTask ||
								loading
							}
							className={cn(
								"h-10 w-10 flex items-center justify-center rounded-lg transition-all border shadow-sm enabled:active:scale-95 disabled:opacity-50 disabled:cursor-wait",
								"bg-blue-600 text-white border-blue-600 enabled:hover:bg-blue-700",
								!(
									hasActiveTask ||
									loading
								) &&
									"enabled:cursor-pointer",
							)}
						>
							<Send
								size={
									18
								}
							/>
						</button>
					</Tooltip>
				</div>
			</div>

			<div className="space-y-4">
				<div className="flex flex-row flex-wrap items-center gap-2 sm:gap-3">
					<button
						onClick={() => {
							setIsBulkMode(
								!isBulkMode,
							);
							setSelectedIds(
								[],
							);
						}}
						className={cn(
							"flex items-center gap-2 px-4 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-fit justify-between enabled:cursor-pointer enabled:active:scale-95",
							isBulkMode
								? "border-blue-400 text-blue-600 bg-blue-50/50"
								: "border-zinc-200 text-zinc-600 enabled:hover:border-zinc-300",
						)}
					>
						<CheckSquare
							size={
								16
							}
							className={
								isBulkMode
									? "text-blue-600"
									: "text-zinc-400"
							}
						/>
						<span className="whitespace-nowrap">
							Pilih
							Banyak
						</span>
					</button>

					<div
						ref={
							sortRef
						}
						className="relative w-fit"
					>
						<button
							onClick={() =>
								setIsSortOpen(
									!isSortOpen,
								)
							}
							className={cn(
								"flex items-center justify-between gap-2 px-4 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-fit enabled:cursor-pointer enabled:active:scale-95",
								isSortOpen
									? "border-zinc-400 text-zinc-900"
									: "border-zinc-200 text-zinc-600 enabled:hover:border-zinc-300",
							)}
						>
							<div className="flex items-center gap-2">
								{isSortLoading ? (
									<Loader2
										size={
											16
										}
										className="animate-spin text-blue-500"
									/>
								) : (
									<SortAsc
										size={
											16
										}
										className="text-zinc-400"
									/>
								)}
								<span className="whitespace-nowrap">
									{sortOptions.find(
										(
											o,
										) =>
											o.v ===
												sortConfig.key &&
											o.d ===
												sortConfig.direction,
									)
										?.l ||
										"Sortir"}
								</span>
							</div>
							<ChevronDown
								size={
									14
								}
								className={cn(
									"transition-transform",
									isSortOpen &&
										"rotate-180",
								)}
							/>
						</button>
						{isSortOpen && (
							<div className="absolute top-full left-0 mt-1 w-52 bg-white border border-zinc-200 rounded-xl shadow-lg z-50 py-1 animate-in fade-in zoom-in-95 duration-100 max-h-70 overflow-y-auto custom-scrollbar">
								{sortOptions.map(
									(
										opt,
									) => (
										<button
											key={`${opt.v}-${opt.d}`}
											onClick={() => {
												pendingIndicatorRef.current =
													"sort";
												setIsSortLoading(
													true,
												);
												setSortConfig(
													{
														key: opt.v,
														direction: opt.d,
													},
												);
												setIsSortOpen(
													false,
												);
											}}
											className={cn(
												"w-full text-left px-4 py-2.5 text-sm font-medium enabled:hover:bg-zinc-50 flex items-center justify-between",
												sortConfig.key ===
													opt.v &&
													sortConfig.direction ===
														opt.d
													? "text-blue-600 bg-blue-50"
													: "text-zinc-700",
											)}
										>
											{
												opt.l
											}
											{sortConfig.key ===
												opt.v &&
												sortConfig.direction ===
													opt.d && (
													<Check
														size={
															14
														}
													/>
												)}
										</button>
									),
								)}
							</div>
						)}
					</div>

					<div
						ref={
							filterRef
						}
						className="relative w-fit"
					>
						<button
							onClick={() =>
								setIsFilterOpen(
									!isFilterOpen,
								)
							}
							className={cn(
								"flex items-center justify-between gap-2 px-4 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-fit enabled:cursor-pointer enabled:active:scale-95",
								isFilterOpen
									? "border-zinc-400 text-zinc-900"
									: "border-zinc-200 text-zinc-600 enabled:hover:border-zinc-300",
							)}
						>
							<div className="flex items-center gap-2">
								{isFilterLoading ? (
									<Loader2
										size={
											16
										}
										className="animate-spin text-blue-500"
									/>
								) : (
									<Filter
										size={
											16
										}
										className="text-zinc-400"
									/>
								)}
								<span className="whitespace-nowrap">
									{filterOptions.find(
										(
											o,
										) =>
											o.value ===
											filterStatus,
									)
										?.label ||
										"Filter"}
								</span>
							</div>
							<ChevronDown
								size={
									14
								}
								className={cn(
									"transition-transform",
									isFilterOpen &&
										"rotate-180",
								)}
							/>
						</button>
						{isFilterOpen && (
							<div className="absolute top-full left-0 mt-1 w-56 bg-white border border-zinc-200 rounded-xl shadow-lg z-50 py-1 animate-in fade-in zoom-in-95 duration-100 max-h-60 overflow-y-auto custom-scrollbar">
								{filterOptions.map(
									(
										opt,
									) => (
										<button
											key={
												opt.value
											}
											onClick={() => {
												pendingIndicatorRef.current =
													"filter";
												setIsFilterLoading(
													true,
												);
												setFilterStatus(
													opt.value,
												);
												setIsFilterOpen(
													false,
												);
												setCurrentPage(
													1,
												);
											}}
											className={cn(
												"w-full text-left px-4 py-2.5 text-sm font-medium enabled:hover:bg-zinc-50 flex items-center justify-between",
												filterStatus ===
													opt.value
													? "text-blue-600 bg-blue-50"
													: "text-zinc-700",
											)}
										>
											{
												opt.label
											}
											{filterStatus ===
												opt.value && (
												<Check
													size={
														14
													}
												/>
											)}
										</button>
									),
								)}
							</div>
						)}
					</div>

					<div className="relative flex-1 min-w-[200px]">
						<Search
							className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
							size={
								16
							}
						/>
						<input
							type="text"
							placeholder="Cari nama peserta..."
							className="bg-white border border-zinc-200 rounded-xl py-2.5 pl-10 pr-10 text-sm w-full outline-none font-medium shadow-sm focus:border-zinc-400 transition-colors"
							value={
								searchTerm
							}
							onChange={(
								e,
							) =>
								setSearchTerm(
									e
										.target
										.value,
								)
							}
						/>
						<div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center">
							{loading ? (
								<Loader2
									size={
										16
									}
									className="animate-spin text-blue-500"
								/>
							) : searchTerm ? (
								<button
									onClick={() =>
										setSearchTerm(
											"",
										)
									}
									className="p-1 bg-zinc-100 rounded-full text-zinc-500 hover:bg-zinc-200 transition-all cursor-pointer"
								>
									<X
										size={
											12
										}
									/>
								</button>
							) : null}
						</div>
					</div>
				</div>
				<AnimatePresence>
					{selectedIds.length >
						0 && (
						<motion.div
							initial={{
								y: 50,
								opacity: 0,
							}}
							animate={{
								y: 0,
								opacity: 1,
							}}
							exit={{
								y: 50,
								opacity: 0,
							}}
							className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-fit max-w-[95%]"
						>
							<div className="bg-zinc-900/95 backdrop-blur-md text-white px-4 md:px-6 py-2.5 md:py-2 rounded-2xl shadow-2xl flex items-center gap-3 md:gap-6 border border-white/10">
								<div className="flex flex-col items-center gap-1 min-w-[45px] md:min-w-0">
									<span className="text-base md:text-lg font-black leading-none">
										{
											selectedIds.length
										}
									</span>
									<span className="text-[8px] md:text-[9px] font-bold uppercase tracking-widest text-zinc-500 whitespace-nowrap">
										Terpilih
									</span>
								</div>
								<div className="h-8 md:h-10 w-px bg-zinc-700" />
								<div className="flex gap-2 md:gap-3">
									<button
										onClick={
											handleBulkDelete
										}
										className="flex flex-col md:flex-row items-center gap-1 md:gap-2 p-2 md:py-2 md:px-4 bg-white/5 hover:bg-red-500/20 rounded-lg transition-all group min-w-[60px] md:min-w-0 cursor-pointer active:scale-95"
									>
										<Trash2
											size={
												16
											}
											className="md:w-[18px] group-hover:text-red-400 transition-colors"
										/>
										<span className="text-[9px] md:text-[10px] font-bold uppercase tracking-wider group-hover:text-red-400 transition-colors">
											Hapus
										</span>
									</button>
								</div>
								<div className="h-8 md:h-10 w-px bg-zinc-700" />
								<button
									onClick={() =>
										setSelectedIds(
											[],
										)
									}
									className="p-1.5 md:p-2 hover:bg-white/10 rounded-full transition-all text-zinc-400 hover:text-white"
								>
									<X
										size={
											18
										}
										className="md:w-5 md:h-5"
									/>
								</button>
							</div>
						</motion.div>
					)}
				</AnimatePresence>
				<AdminTable
					activeTab="results"
					user={
						user
					}
					loading={
						loading
					}
					error={
						isError
					}
					loadingText="Hasil Ujian"
					data={
						data
					}
					currentPage={
						currentPage
					}
					itemsPerPage={
						itemsPerPage
					}
					isBulkMode={
						isBulkMode
					}
					selectedIds={
						selectedIds
					}
					onSelect={(
						id,
					) =>
						setSelectedIds(
							(
								prev,
							) =>
								prev.includes(
									id,
								)
									? prev.filter(
											(
												i,
											) =>
												i !==
												id,
										)
									: [
											...prev,
											id,
										],
						)
					}
					onSelectAll={
						handleSelectAll
					}
					onDetail={
						openDetail
					}
					onDelete={
						handleDelete
					}
				/>{" "}
				<Pagination
					disabled={
						loading
					}
					currentPage={
						currentPage
					}
					totalPages={Math.max(
						1,
						Math.ceil(
							totalServerItems /
								itemsPerPage,
						),
					)}
					itemsPerPage={
						itemsPerPage
					}
					setItemsPerPage={
						setItemsPerPage
					}
					setCurrentPage={
						setCurrentPage
					}
					totalItems={
						totalServerItems
					}
				/>
			</div>
			<DetailModal
				isOpen={
					isDetailModalOpen
				}
				onClose={() =>
					setIsDetailModalOpen(
						false,
					)
				}
				activeTab="results"
				user={
					user
				}
				selectedItem={
					selectedItem
				}
				loading={
					isDetailLoading
				}
			/>
		</div>
	);
};

export default Results;

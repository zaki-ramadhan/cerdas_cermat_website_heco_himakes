import React, { useState, useEffect, useCallback, useRef } from "react";
import { useOutletContext, useLocation } from "react-router";
import {
	RefreshCw,
	Search,
	ChevronDown,
	Filter,
	Check,
	SortAsc,
	Mail,
	Trash2,
	RotateCcw,
	CheckSquare,
	X,
	Radio,
	Video,
	Loader2,
	ClipboardList,
	Info,
} from "lucide-react";
import { toast } from "react-toastify";
import { motion, AnimatePresence } from "framer-motion";

import api from "@/api/axios";
import { cn } from "@/utils/utils";
import { useAutoRefresh } from "@/hooks/useAutoRefresh";
import { Button, Tooltip } from "@/components/ui";
import AdminTable from "@/components/admin/AdminTable";
import DetailModal from "@/components/admin/DetailModal";
import Pagination from "@/components/admin/Pagination";

const Participants = () => {
	const {
		user,
		askConfirmation,
		hasActiveTask,
		showProcessInfo,
		handleCopy,
	} = useOutletContext();
	const location = useLocation();

	const [data, setData] = useState([]);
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
	const [selectedIds, setSelectedIds] = useState([]);
	const [isBulkMode, setIsBulkMode] = useState(false);
	const [isDeleteProcessing, setIsDeleteProcessing] =
		useState(false);
	const [
		isBulkDeleteProcessing,
		setIsBulkDeleteProcessing,
	] = useState(false);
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

	const fetchData = useCallback(
		async (
			isManual = false,
			isAuto = false,
		) => {
			if (
				!user
			) {
				setLoading(
					false,
				);
				return;
			}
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
				"participants-fetch";
			const subject =
				"Peserta";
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

			// Trigger loading state for UI indicators (like search spinner)
			// Set loading to true if manual refresh, initial load, or if triggered by search/filter (not auto-refresh)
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
					sortConfig.direction ||
					"desc";
				const sortKey =
					sortConfig.key ||
					"newest";

				const res =
					await api.get(
						`/admin/participants?page=${currentPage}&per_page=${itemsPerPage}&search=${debouncedSearch}&status=${filterStatus}&sort_key=${sortKey}&sort_dir=${sortDir}`,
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
			user?.id,
			currentPage,
			itemsPerPage,
			debouncedSearch,
			filterStatus,
			sortConfig.key,
			sortConfig.direction,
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

	const filterOptions = [
		{
			value: "all",
			label: "Semua Status",
		},
		{
			value: "in_progress",
			label: "Mengerjakan",
		},
		{
			value: "submitted",
			label: "Selesai Ujian",
		},
		{
			value: "violation",
			label: "Indikasi Curang",
		},
		{
			value: "idle",
			label: "Belum Mulai",
		},
	];

	const sortOptions = [
		{
			v: "newest",
			l: "Data Terbaru",
		},
		{
			v: "oldest",
			l: "Data Terlama",
		},
		{ v: "az", l: "Nama A-Z" },
		{ v: "za", l: "Nama Z-A" },
		{
			v: "score_desc",
			l: "Skor Tertinggi",
		},
		{
			v: "score_asc",
			l: "Skor Terendah",
		},
	];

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
				// Ambil SEMUA ID dari server sesuai filter
				const res =
					await api.get(
						`/admin/all-ids?target=participants&search=${debouncedSearch}&status=${filterStatus}`,
					);
				setSelectedIds(
					res.data,
				);
				toast.update(
					loadToast,
					{
						render: `${res.data.length} peserta terpilih`,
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
			// Jika uncheck, cukup kosongkan pilihan
			setSelectedIds(
				[],
			);
		}
	};

	const handleBulkAction = async (type) => {
		if (isBulkDeleteProcessing)
			return;
		if (
			selectedIds.length ===
			0
		)
			return;
		const isDelete =
			type ===
			"delete";

		const inProgressIds =
			new Set(
				data
					.filter(
						(
							d,
						) =>
							selectedIds.includes(
								d.id,
							) &&
							d
								.latest_exam_attempt
								?.status ===
								"in_progress",
					)
					.map(
						(
							d,
						) =>
							d.id,
					),
			);
		const deletableIds =
			selectedIds.filter(
				(
					id,
				) =>
					!inProgressIds.has(
						id,
					),
			);

		const confirmMessage =
			isDelete ? (
				<>
					Anda
					akan
					menghapus{" "}
					<strong>
						{
							selectedIds.length
						}{" "}
						peserta
					</strong>{" "}
					terpilih
					secara
					massal.
					<br />
					<span className="text-zinc-500 text-xs">
						{inProgressIds.size >
						0
							? `${inProgressIds.size} peserta sedang mengerjakan ujian dan akan dilewati dari penghapusan.`
							: "Tidak ada peserta yang sedang mengerjakan ujian."}
					</span>
				</>
			) : (
				<>
					Anda
					akan{" "}
					<strong>
						menghapus
						seluruh
						progres
						pengerjaan
					</strong>{" "}
					untuk{" "}
					<span className="font-medium text-zinc-900">
						{
							selectedIds.length
						}{" "}
						peserta
					</span>

					.
					Peserta
					terpilih
					akan
					dipaksa{" "}
					<strong>
						mengulang
						ujian
						dari
						awal
					</strong>{" "}
					dan
					nilai
					sebelumnya
					akan
					hilang.
				</>
			);

		askConfirmation(
			async () => {
				const loadToast =
					toast.loading(
						`${isDelete ? "Menyiapkan penghapusan" : "Mereset"} ${selectedIds.length} data...`,
					);
				try {
					if (
						isDelete
					) {
						if (
							deletableIds.length ===
							0
						) {
							toast.update(
								loadToast,
								{
									render: "Semua peserta terpilih sedang mengerjakan ujian. Penghapusan dibatalkan.",
									type: "info",
									isLoading: false,
									autoClose: 3000,
								},
							);
							return;
						}
						setIsBulkDeleteProcessing(
							true,
						);
						const res =
							await api.post(
								"/admin/participants/bulk-delete-with-email",
								{
									ids: deletableIds,
								},
							);
						toast.update(
							loadToast,
							{
								render:
									res
										.data
										?.message ||
									`Penghapusan dijadwalkan untuk ${deletableIds.length} peserta.`,
								type: "success",
								isLoading: false,
								autoClose: 4000,
							},
						);
						showProcessInfo?.(
							"Penghapusan massal dijadwalkan. Sistem akan mengirim email terlebih dahulu sebelum menghapus akun.",
						);
					} else {
						await api.post(
							"/admin/bulk-action",
							{
								type,
								target: "participants",
								ids: selectedIds,
							},
						);
						toast.update(
							loadToast,
							{
								render: `Aksi masal berhasil! ${selectedIds.length} data telah di-${isDelete ? "hapus" : "reset"}.`,
								type: "success",
								isLoading: false,
								autoClose: 3000,
							},
						);
					}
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
							render: `Gagal memproses data`,
							type: "error",
							isLoading: false,
							autoClose: 3000,
						},
					);
				} finally {
					setIsBulkDeleteProcessing(
						false,
					);
				}
			},
			{
				title: isDelete
					? `Hapus ${selectedIds.length} Peserta?`
					: `Reset ${selectedIds.length} Peserta?`,
				message: confirmMessage,
				confirmText: isDelete
					? "Ya, Hapus Permanen"
					: "Ya, Reset Progres",
				type: isDelete
					? "danger"
					: "warning",
			},
		);
	};

	const handleDelete = (id) => {
		if (isDeleteProcessing)
			return;
		const item = data.find(
			(
				p,
			) =>
				p.id ===
				id,
		);
		if (
			item
				?.latest_exam_attempt
				?.status ===
			"in_progress"
		) {
			toast.info(
				"Peserta sedang mengerjakan ujian. Penghapusan dinonaktifkan.",
			);
			return;
		}
		askConfirmation(
			async () => {
				const toastId =
					toast.loading(
						"Menjadwalkan penghapusan peserta...",
					);
				try {
					setIsDeleteProcessing(
						true,
					);
					const res =
						await api.post(
							`/admin/participants/delete-with-email/${id}`,
						);
					toast.update(
						toastId,
						{
							render:
								res
									.data
									?.message ||
								"Penghapusan dijadwalkan. Email akan dikirim sebelum akun dihapus.",
							type: "success",
							isLoading: false,
							autoClose: 4000,
						},
					);
					showProcessInfo?.(
						"Penghapusan dijadwalkan. Sistem akan mengirim email terlebih dahulu sebelum menghapus akun.",
					);
					fetchData();
				} catch (error) {
					toast.update(
						toastId,
						{
							render: "Gagal menjadwalkan penghapusan peserta.",
							type: "error",
							isLoading: false,
							autoClose: 3000,
						},
					);
				} finally {
					setIsDeleteProcessing(
						false,
					);
				}
			},
			{
				title: "Hapus Peserta Ini?",
				message: (
					<>
						Menghapus
						peserta{" "}
						<strong>
							{
								item?.name
							}
						</strong>{" "}
						akan
						melenyapkan
						seluruh
						data
						akun,
						profil,
						dan{" "}
						<strong>
							riwayat
							skor
							ujian
						</strong>{" "}
						mereka
						dari
						database
						secara
						permanen.
						<br />
						<span className="mt-3 flex items-start gap-2 rounded-lg border border-blue-100 bg-blue-50/60 px-3 py-2 text-xs text-blue-700">
							<Info
								size={
									14
								}
								className="mt-0.5 shrink-0"
							/>
							<span className="leading-relaxed">
								Email
								pemberitahuan
								akan
								dikirim
								terlebih
								dahulu
								sebelum
								penghapusan
								dilakukan.
							</span>
						</span>
					</>
				),
				confirmText: "Ya, Hapus & Kirim Email",
				type: "danger",
			},
		);
	};

	return (
		<div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500">
			<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
				<div>
					<h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">
						Daftar
						Peserta
					</h1>
					<p className="text-sm text-zinc-500 mt-1 font-medium">
						Monitoring
						aktivitas
						dan
						kelola
						data
						seluruh
						peserta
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
									: "bg-white text-zinc-400 border-zinc-200 enabled:hover:text-zinc-600",
								!loading &&
									"enabled:cursor-pointer",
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
							className="h-10 w-10 p-0 bg-white border border-zinc-200 enabled:hover:bg-zinc-50 shadow-sm enabled:active:scale-95 disabled:opacity-50 disabled:cursor-wait"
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
											sortConfig.key,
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
							<div className="absolute top-full left-0 mt-1 w-48 bg-white border border-zinc-200 rounded-xl shadow-lg z-50 py-1 animate-in fade-in zoom-in-95 duration-100 max-h-70 overflow-y-auto custom-scrollbar">
								{sortOptions.map(
									(
										opt,
									) => (
										<button
											key={
												opt.v
											}
											onClick={() => {
												pendingIndicatorRef.current =
													"sort";
												setIsSortLoading(
													true,
												);
												setSortConfig(
													{
														key: opt.v,
														direction: "desc",
													},
												);
												setIsSortOpen(
													false,
												);
											}}
											className={cn(
												"w-full text-left px-4 py-2.5 text-sm font-medium enabled:hover:bg-zinc-50 flex items-center justify-between",
												sortConfig.key ===
													opt.v
													? "text-blue-600 bg-blue-50"
													: "text-zinc-700",
											)}
										>
											{
												opt.l
											}
											{sortConfig.key ===
												opt.v && (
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
							placeholder="Cari peserta..."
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
										disabled={
											isBulkDeleteProcessing
										}
										onClick={() =>
											handleBulkAction(
												"reset",
											)
										}
										className="flex flex-col md:flex-row items-center gap-1 md:gap-2 p-2 md:py-2 md:px-4 bg-white/5 enabled:hover:bg-amber-500/20 rounded-lg transition-all group min-w-[60px] md:min-w-0 enabled:cursor-pointer enabled:active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
									>
										<RotateCcw
											size={
												16
											}
											className="md:w-[18px] enabled:group-hover:text-amber-400 transition-colors"
										/>
										<span className="text-[9px] md:text-[10px] font-bold uppercase tracking-wider enabled:group-hover:text-amber-400 transition-colors">
											Reset
										</span>
									</button>
									<button
										disabled={
											isBulkDeleteProcessing
										}
										onClick={() =>
											handleBulkAction(
												"delete",
											)
										}
										className="flex flex-col md:flex-row items-center gap-1 md:gap-2 p-2 md:py-2 md:px-4 bg-white/5 enabled:hover:bg-red-500/20 rounded-lg transition-all group min-w-[60px] md:min-w-0 enabled:cursor-pointer enabled:active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
									>
										<Trash2
											size={
												16
											}
											className="md:w-[18px] enabled:group-hover:text-red-400 transition-colors"
										/>
										<span className="text-[9px] md:text-[10px] font-bold uppercase tracking-wider enabled:group-hover:text-red-400 transition-colors">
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
					activeTab="participants"
					user={
						user
					}
					loading={
						loading
					}
					error={
						isError
					}
					loadingText="Peserta"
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
					onCopy={(
						text,
					) =>
						handleCopy(
							text,
							"Kode Akses",
						)
					}
					onDetail={(
						item,
					) => {
						setSelectedItem(
							item,
						);
						setIsDetailModalOpen(
							true,
						);
					}}
					onDelete={
						handleDelete
					}
				/>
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
				activeTab="participants"
				user={
					user
				}
				selectedItem={
					selectedItem
				}
			/>
		</div>
	);
};

export default Participants;

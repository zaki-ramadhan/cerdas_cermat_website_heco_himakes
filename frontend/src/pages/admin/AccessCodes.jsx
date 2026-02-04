import React, {
	useState,
	useEffect,
	useMemo,
	useRef,
	useCallback,
} from "react";
import { useOutletContext } from "react-router";
import {
	Plus,
	RefreshCw,
	Search,
	ChevronDown,
	ChevronLeft,
	ChevronRight,
	CheckSquare,
	X,
	Trash2,
	ShieldAlert,
	Zap,
	Radio,
	Video,
	SortAsc,
	Filter,
	Check,
	Loader2,
} from "lucide-react";
import { toast } from "react-toastify";
import { motion, AnimatePresence } from "framer-motion";

import api from "@/api/axios";
import { cn } from "@/utils/utils";
import { useAdminActions } from "@/hooks/useAdminActions";
import { useAutoRefresh } from "@/hooks/useAutoRefresh";
import { Button, Tooltip } from "@/components/ui";
import AdminTable from "@/components/admin/AdminTable";
import FormModal from "@/components/admin/FormModal";
import Pagination from "@/components/admin/Pagination";

const AccessCodes = () => {
	const {
		askConfirmation,
		showProcessInfo,
		handleCopy,
		hasActiveTask,
	} = useOutletContext();
	const [data, setData] = useState([]);
	const [loading, setLoading] = useState(true);
	const [isError, setIsError] = useState(false);
	const [searchTerm, setSearchTerm] = useState("");
	const [debouncedSearch, setDebouncedSearch] =
		useState("");
	const [currentPage, setCurrentPage] = useState(1);
	const [itemsPerPage, setItemsPerPage] = useState(
		window.innerWidth < 768
			? 5
			: 10,
	);
	const [isModalOpen, setIsModalOpen] = useState(false);
	const [editMode, setEditMode] = useState(false);
	const [selectedItem, setSelectedItem] =
		useState(null);
	const [formData, setFormData] = useState({});
	const [formErrors, setFormErrors] = useState({});
	const [selectedIds, setSelectedIds] = useState([]);
	const [isBulkMode, setIsBulkMode] = useState(false);
	const [isInitialized, setIsInitialized] =
		useState(false);
	const abortControllerRef = useRef(null);

	const [filterStatus, setFilterStatus] =
		useState("all");
	const [isFilterOpen, setIsFilterOpen] =
		useState(false);
	const [isFilterLoading, setIsFilterLoading] =
		useState(false);
	const filterRef = useRef(null);

	const [sortConfig, setSortConfig] = useState({
		key: "newest",
		direction: "desc",
	});
	const [isSortOpen, setIsSortOpen] = useState(false);
	const [isSortLoading, setIsSortLoading] =
		useState(false);
	const sortRef = useRef(null);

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
				"access-codes-fetch";
			const subject =
				"Kode Akses";

			// Munculkan loading toast jika manual refresh ATAU loading awal (bukan auto-refresh)
			if (
				isManual ||
				(!isInitialized &&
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
			setIsError(
				false,
			);
			try {
				const res =
					await api.get(
						`/admin/access-codes?search=${debouncedSearch}&status=${filterStatus}`,
						{
							signal,
						},
					);
				setData(
					res.data,
				);

				if (
					isManual ||
					(!isInitialized &&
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
				setIsInitialized(
					true,
				);
				setLoading(
					false,
				);
			} catch (err) {
				if (
					err.name ===
						"CanceledError" ||
					err.code ===
						"ERR_CANCELED"
				) {
					return;
				}
				setIsError(
					true,
				);
				setLoading(
					false,
				);
				const errorMsg = `Gagal memuat ${subject}.`;
				if (
					isManual ||
					(!isInitialized &&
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
				abortControllerRef.current =
					null;
			}
		},
		[
			debouncedSearch,
			filterStatus,
			isInitialized,
		],
	);

	const { deleteItem, createOrUpdate } =
		useAdminActions(fetchData);
	const {
		isAutoRefresh,
		countdown,
		toggleAutoRefresh,
	} = useAutoRefresh(() => fetchData(false, true));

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
						`/admin/all-ids?target=access-codes&search=${debouncedSearch}&status=${filterStatus}`,
					);
				setSelectedIds(
					res.data,
				);
				toast.update(
					loadToast,
					{
						render: `${res.data.length} kode terpilih`,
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

	useEffect(() => {
		const handleClickOutside = (
			event,
		) => {
			if (
				filterRef.current &&
				!filterRef.current.contains(
					event.target,
				)
			)
				setIsFilterOpen(
					false,
				);
			if (
				sortRef.current &&
				!sortRef.current.contains(
					event.target,
				)
			)
				setIsSortOpen(
					false,
				);
		};
		document.addEventListener(
			"mousedown",
			handleClickOutside,
		);
		return () =>
			document.removeEventListener(
				"mousedown",
				handleClickOutside,
			);
	}, []);

	useEffect(() => {
		setCurrentPage(1);
	}, [
		debouncedSearch,
		filterStatus,
		sortConfig.key,
		sortConfig.direction,
	]);

	useEffect(() => {
		setIsSortLoading(false);
		setIsFilterLoading(false);
	}, [
		filterStatus,
		sortConfig.key,
		sortConfig.direction,
	]);

	const handleFormSubmit = async (e) => {
		e.preventDefault();
		setFormErrors({});
		const result =
			await createOrUpdate(
				"access-codes",
				editMode,
				selectedItem?.id,
				formData,
			);
		if (result.success) {
			setIsModalOpen(
				false,
			);
		} else if (result.errors) {
			setFormErrors(
				result.errors,
			);
		}
	};

	const openEditModal = (item) => {
		setSelectedItem(item);
		setEditMode(true);
		const formatForInput = (
			isoString,
		) =>
			isoString
				? new Date(
						isoString,
					)
						.toISOString()
						.slice(
							0,
							16,
						)
				: "";
		setFormData({
			id: item.id,
			code: item.code,
			duration: item.duration,
			usage_limit: item.usage_limit,
			start_at: formatForInput(
				item.start_at,
			),
			expires_at: formatForInput(
				item.expires_at,
			),
		});
		setFormErrors({});
		setIsModalOpen(true);
	};

	const handleToggleActive = async (id) => {
		const toastId =
			toast.loading(
				"Sedang mengubah status kode...",
			);
		try {
			const res =
				await api.patch(
					`/admin/access-codes/toggle/${id}`,
				);
			toast.update(
				toastId,
				{
					render: res
						.data
						.message,
					type: "success",
					isLoading: false,
					autoClose: 3000,
				},
			);
			fetchData();
		} catch (err) {
			toast.update(
				toastId,
				{
					render:
						err
							.response
							?.data
							?.message ||
						"Gagal mengubah status kode.",
					type: "error",
					isLoading: false,
					autoClose: 3000,
				},
			);
		}
	};

	const handleSendAccessCode = (code) => {
		if (hasActiveTask) return;

		askConfirmation(
			async () => {
				const loadToast =
					toast.loading(
						`Sedang menyiapkan pengiriman kode ${code.code}...`,
					);
				try {
					const res =
						await api.post(
							"/admin/access-codes/send",
							{
								access_code_id: code.id,
							},
						);
					toast.dismiss(
						loadToast,
					);
					showProcessInfo(
						res
							.data
							.message,
					);
				} catch (err) {
					const errorMsg =
						err
							.response
							?.data
							?.message ||
						"Gagal mengirim kode akses.";
					toast.update(
						loadToast,
						{
							render: errorMsg,
							type: "error",
							isLoading: false,
							autoClose: 5000,
						},
					);
				}
			},
			{
				title: "Kirim Kode?",
				message: `Kirim '${code.code}' ke seluruh peserta terverifikasi?`,
				type: "info",
			},
		);
	};

	const handleDelete = (id) => {
		const item = data.find(
			(
				c,
			) =>
				c.id ===
				id,
		);
		askConfirmation(
			async () => {
				const toastId =
					toast.loading(
						"Sedang menghapus kode akses...",
					);
				try {
					await deleteItem(
						"access-codes",
						id,
					);
					toast.update(
						toastId,
						{
							render: "Kode akses berhasil dihapus.",
							type: "success",
							isLoading: false,
							autoClose: 3000,
						},
					);
				} catch (error) {
					toast.update(
						toastId,
						{
							render: "Gagal menghapus kode akses.",
							type: "error",
							isLoading: false,
							autoClose: 3000,
						},
					);
				}
			},
			{
				title: "Hapus Kode Akses?",
				message: (
					<>
						Menghapus
						kode{" "}
						<strong>
							{
								item?.code
							}
						</strong>{" "}
						akan
						menghentikan
						seluruh
						akses
						login
						menggunakan
						token
						ini.
						Peserta
						yang
						belum
						masuk{" "}
						<strong>
							tidak
							akan
							bisa
							memulai
							ujian
						</strong>{" "}
						menggunakan
						kode
						ini
						lagi.
					</>
				),
				confirmText: "Ya, Hapus Kode",
				type: "danger",
			},
		);
	};

	const handleBulkAction = async () => {
		askConfirmation(
			async () => {
				const loadToast =
					toast.loading(
						`Sedang menghapus ${selectedIds.length} kode akses...`,
					);
				try {
					await api.post(
						"/admin/bulk-action",
						{
							type: "delete",
							target: "access-codes",
							ids: selectedIds,
						},
					);
					toast.update(
						loadToast,
						{
							render: `Berhasil menghapus ${selectedIds.length} kode akses terpilih.`,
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
				title: `Hapus ${selectedIds.length} Kode Sekaligus?`,
				message: (
					<>
						Tindakan
						ini
						akan{" "}
						<strong>
							menghapus
							massal
						</strong>{" "}
						token
						terpilih.
						Seluruh
						calon
						peserta
						yang
						memegang
						kode
						ini{" "}
						<strong>
							tidak
							akan
							memiliki
							akses
						</strong>{" "}
						masuk
						ke
						pengerjaan
						ujian.
					</>
				),
				confirmText: "Ya, Hapus Semua Token",
				type: "danger",
			},
		);
	};

	const processedData = useMemo(() => {
		let result = [...data];

		if (
			filterStatus !==
			"all"
		) {
			const now =
				new Date();
			if (
				filterStatus ===
				"active"
			) {
				result =
					result.filter(
						(
							item,
						) =>
							item.is_active &&
							(!item.expires_at ||
								new Date(
									item.expires_at,
								) >
									now) &&
							(item.usage_limit ===
								0 ||
								item.usage_count <
									item.usage_limit),
					);
			} else if (
				filterStatus ===
				"inactive"
			) {
				result =
					result.filter(
						(
							item,
						) =>
							!item.is_active,
					);
			} else if (
				filterStatus ===
				"expired"
			) {
				result =
					result.filter(
						(
							item,
						) =>
							item.expires_at &&
							new Date(
								item.expires_at,
							) <=
								now,
					);
			} else if (
				filterStatus ===
				"full"
			) {
				result =
					result.filter(
						(
							item,
						) =>
							item.usage_limit >
								0 &&
							item.usage_count >=
								item.usage_limit,
					);
			}
		}

		if (sortConfig.key) {
			result.sort(
				(
					a,
					b,
				) => {
					let aVal,
						bVal;
					if (
						sortConfig.key ===
							"az" ||
						sortConfig.key ===
							"za"
					) {
						aVal =
							(
								a.code ||
								""
							).toLowerCase();
						bVal =
							(
								b.code ||
								""
							).toLowerCase();
						if (
							sortConfig.key ===
							"za"
						)
							[
								aVal,
								bVal,
							] =
								[
									bVal,
									aVal,
								];
					} else if (
						sortConfig.key ===
						"newest"
					) {
						aVal =
							new Date(
								b.created_at ||
									0,
							);
						bVal =
							new Date(
								a.created_at ||
									0,
							);
					} else if (
						sortConfig.key ===
						"oldest"
					) {
						aVal =
							new Date(
								a.created_at ||
									0,
							);
						bVal =
							new Date(
								b.created_at ||
									0,
							);
					} else if (
						sortConfig.key ===
						"usage_desc"
					) {
						aVal =
							b.usage_count ||
							0;
						bVal =
							a.usage_count ||
							0;
					} else if (
						sortConfig.key ===
						"usage_asc"
					) {
						aVal =
							a.usage_count ||
							0;
						bVal =
							b.usage_count ||
							0;
					} else if (
						sortConfig.key ===
						"duration_desc"
					) {
						aVal =
							b.duration ||
							0;
						bVal =
							a.duration ||
							0;
					} else if (
						sortConfig.key ===
						"duration_asc"
					) {
						aVal =
							a.duration ||
							0;
						bVal =
							b.duration ||
							0;
					}
					return aVal <
						bVal
						? -1
						: aVal >
							  bVal
							? 1
							: 0;
				},
			);
		}
		return result;
	}, [data, filterStatus, sortConfig]);

	const sortOptions = [
		{
			value: "newest",
			label: "Data Terbaru",
		},
		{
			value: "oldest",
			label: "Data Terlama",
		},
		{
			value: "az",
			label: "Kode A-Z",
		},
		{
			value: "za",
			label: "Kode Z-A",
		},
		{
			value: "usage_desc",
			label: "Terpakai Banyak",
		},
		{
			value: "usage_asc",
			label: "Terpakai Sedikit",
		},
		{
			value: "duration_desc",
			label: "Durasi Terlama",
		},
		{
			value: "duration_asc",
			label: "Durasi Tercepat",
		},
	];

	const filterOptions = [
		{
			value: "all",
			label: "Semua Kode",
		},
		{
			value: "active",
			label: "Siap Pakai",
		},
		{
			value: "inactive",
			label: "Dinonaktifkan",
		},
		{
			value: "expired",
			label: "Sudah Berakhir",
		},
		{
			value: "full",
			label: "Kuota Penuh",
		},
	];

	const paginatedData = useMemo(
		() =>
			processedData.slice(
				(currentPage -
					1) *
					itemsPerPage,
				currentPage *
					itemsPerPage,
			),
		[
			processedData,
			currentPage,
			itemsPerPage,
		],
	);
	const totalPages = Math.max(
		1,
		Math.ceil(
			processedData.length /
				itemsPerPage,
		),
	);

	return (
		<div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500">
			<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
				<div>
					<h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">
						Kode
						Akses
					</h1>
					<p className="text-sm text-zinc-500 mt-1 font-medium">
						Manajemen
						token
						&
						pengaturan
						kode
						otomatis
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
									? "bg-red-600 text-white border-red-600 animate-pulse"
									: "bg-white text-zinc-400 border-zinc-200 hover:text-zinc-600",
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
								className={
									loading
										? "animate-spin"
										: ""
								}
							/>
						</Button>
					</Tooltip>
					<Button
						disabled={
							loading
						}
						onClick={() => {
							setEditMode(
								false,
							);
							setFormData(
								{},
							);
							setIsModalOpen(
								true,
							);
						}}
						className="h-10 pl-3 pr-5 bg-zinc-900 text-white rounded-lg font-semibold enabled:hover:bg-zinc-800 shadow-sm enabled:active:scale-95 disabled:opacity-50 disabled:cursor-wait whitespace-nowrap"
					>
						<Plus
							size={
								18
							}
							className="mr-2"
						/>{" "}
						Tambah
						Kode
					</Button>
				</div>
			</div>

			{data.length ===
				0 &&
				!loading &&
				isInitialized &&
				debouncedSearch ===
					"" &&
				filterStatus ===
					"all" && (
					<motion.div
						initial={{
							opacity: 0,
							y: -10,
						}}
						animate={{
							opacity: 1,
							y: 0,
						}}
						className="bg-red-50 border border-red-100 p-5 rounded-xl flex flex-col sm:flex-row sm:items-center gap-5"
					>
						<div className="flex items-center gap-4 flex-1">
							<div className="bg-red-100 p-2.5 rounded-lg text-red-600 shrink-0">
								<ShieldAlert
									size={
										22
									}
								/>
							</div>
							<div>
								<h4 className="text-sm font-bold text-red-900 tracking-tight">
									Peringatan
									Kritikal
								</h4>
								<p className="text-xs text-red-600 font-medium mt-0.5">
									Sistem
									belum
									memiliki
									kode
									akses.
								</p>
							</div>
						</div>
						<Button
							variant="danger"
							disabled={
								loading
							}
							onClick={() => {
								setEditMode(
									false,
								);
								setFormData(
									{},
								);
								setIsModalOpen(
									true,
								);
							}}
							size="sm"
							className="font-bold text-[10px] uppercase h-10 px-6 rounded-lg shadow-none enabled:active:scale-95 shrink-0 border-0"
						>
							Buat
							Kode
							Pertama
						</Button>
					</motion.div>
				)}

			{data.length >
				0 &&
				!data.some(
					(
						c,
					) =>
						c.is_active,
				) &&
				!loading &&
				isInitialized &&
				debouncedSearch ===
					"" && (
					<motion.div
						initial={{
							opacity: 0,
							y: -10,
						}}
						animate={{
							opacity: 1,
							y: 0,
						}}
						className="bg-amber-50 border border-amber-100 p-5 rounded-xl flex flex-col sm:flex-row sm:items-center gap-5"
					>
						<div className="flex items-center gap-4 flex-1">
							<div className="bg-amber-100 p-2.5 rounded-lg text-amber-600 shrink-0">
								<Zap
									size={
										22
									}
									fill="currentColor"
								/>
							</div>
							<div>
								<h4 className="text-sm font-bold text-amber-900 tracking-tight">
									Otomatisasi
									Pengiriman
									Mati
								</h4>
								<p className="text-xs text-amber-700 font-medium mt-0.5">
									Tidak
									ada
									kode
									yang
									aktif.
								</p>
							</div>
						</div>
						<div className="inline-flex items-center gap-2.5 px-4 py-2 bg-amber-100/50 rounded-lg border border-amber-200/50">
							<div className="w-2 h-2 rounded-full bg-amber-500" />
							<p className="text-[10px] font-black text-amber-800 uppercase tracking-widest">
								Aktifkan
								salah
								satu
								kode
								di
								bawah
							</p>
						</div>
					</motion.div>
				)}

			<div className="space-y-4">
				<div className="flex flex-row flex-wrap justify-start items-center gap-2 sm:gap-3">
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
							"flex items-center gap-2 px-3 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-fit justify-between cursor-pointer active:scale-[0.98]",
							isBulkMode
								? "border-blue-400 text-blue-600 bg-blue-50/50"
								: "border-zinc-200 text-zinc-600 hover:border-zinc-300",
						)}
					>
						<div className="flex items-center gap-2">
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
						</div>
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
								"flex items-center justify-between gap-2 px-3 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-fit cursor-pointer active:scale-95",
								isSortOpen
									? "border-zinc-400 text-zinc-900"
									: "border-zinc-200 text-zinc-600 hover:border-zinc-300",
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
									/>
								)}
								<span className="whitespace-nowrap">
									{sortOptions.find(
										(
											o,
										) =>
											o.value ===
											sortConfig.key,
									)
										?.label ||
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
												opt.value
											}
											onClick={() => {
												setIsSortLoading(
													true,
												);
												setSortConfig(
													{
														key: opt.value,
														direction: "asc",
													},
												);
												setIsSortOpen(
													false,
												);
											}}
											className={cn(
												"w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-zinc-50 flex items-center justify-between",
												sortConfig.key ===
													opt.value
													? "text-blue-600 bg-blue-50/50"
													: "text-zinc-700",
											)}
										>
											{
												opt.label
											}
											{sortConfig.key ===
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
								"flex items-center gap-2 px-3 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-fit justify-between cursor-pointer active:scale-95",
								isFilterOpen
									? "border-zinc-400 text-zinc-900"
									: "border-zinc-200 text-zinc-600 hover:border-zinc-300",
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
									/>
								)}
								<span className="whitespace-nowrap">
									{filterStatus ===
									"all"
										? "Semua Kode"
										: filterOptions.find(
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
							<div className="absolute top-full left-0 mt-1 w-56 bg-white border border-zinc-200 rounded-xl shadow-lg z-50 py-1 animate-in fade-in zoom-in-95 duration-100 max-h-70 overflow-y-auto custom-scrollbar">
								{filterOptions.map(
									(
										opt,
									) => (
										<button
											key={
												opt.value
											}
											onClick={() => {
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
												"w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-zinc-50 flex items-center justify-between",
												filterStatus ===
													opt.value
													? "text-blue-600 bg-blue-50/50"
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
							placeholder="Cari kode..."
							className="bg-white border border-zinc-200 rounded-xl py-2.5 pl-10 pr-10 text-sm w-full outline-none font-medium shadow-sm focus:border-zinc-400 transition-colors"
							value={
								searchTerm
							}
							onChange={(
								e,
							) => {
								setSearchTerm(
									e
										.target
										.value,
								);
								if (
									e
										.target
										.value !==
									searchTerm
								)
									setLoading(
										true,
									);
							}}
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
											handleBulkAction
										}
										className="flex flex-col md:flex-row items-center gap-1 md:gap-2 p-2.5 px-4 bg-white/5 enabled:hover:bg-red-500/20 rounded-lg transition-all group min-w-[70px] md:min-w-0 enabled:cursor-pointer enabled:active:scale-95"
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
					activeTab="access-codes"
					error={
						isError
					}
					loadingText="Kode Akses"
					data={
						paginatedData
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
					onSend={
						handleSendAccessCode
					}
					onDelete={
						handleDelete
					}
					onEdit={
						openEditModal
					}
					onToggleActive={
						handleToggleActive
					}
					loading={
						loading ||
						isFilterLoading ||
						isSortLoading
					}
				/>

				<Pagination
					disabled={
						loading
					}
					currentPage={
						currentPage
					}
					totalPages={
						totalPages
					}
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
						processedData.length
					}
				/>
				<div className="bg-amber-50/50 border border-amber-100 rounded-xl p-5 flex gap-4 mt-4">
					<div className="p-2 bg-amber-100 rounded-lg text-amber-600 shrink-0 h-fit">
						<Zap
							size={
								20
							}
							fill="currentColor"
						/>
					</div>
					<div className="space-y-1">
						<h4 className="text-sm font-bold text-amber-900">
							Informasi
							Fitur
							Auto-Send
						</h4>
						<p className="text-xs text-amber-700 leading-relaxed">
							Kode
							yang
							ditandai
							dengan
							label{" "}
							<strong>
								AUTO-SEND
							</strong>{" "}
							(ikon
							petir
							aktif)
							adalah
							kode
							tunggal
							yang
							dipilih
							sistem
							untuk
							<strong>
								{" "}
								dikirimkan
								secara
								otomatis
							</strong>{" "}
							ke
							email
							peserta.
							Pengiriman
							dipicu
							saat
							peserta
							melakukan
							verifikasi
							email
							atau
							saat
							mereka
							masuk
							ke
							akun
							(login).
							Hanya
							diperbolehkan
							satu
							kode
							aktif
							dalam
							satu
							waktu
							untuk
							menjaga
							integritas
							sistem.
						</p>
					</div>
				</div>
			</div>

			<FormModal
				isOpen={
					isModalOpen
				}
				onClose={() =>
					setIsModalOpen(
						false,
					)
				}
				activeTab="access-codes"
				editMode={
					editMode
				}
				formData={
					formData
				}
				setFormData={
					setFormData
				}
				errors={
					formErrors
				}
				onSubmit={
					handleFormSubmit
				}
			/>
		</div>
	);
};

export default AccessCodes;

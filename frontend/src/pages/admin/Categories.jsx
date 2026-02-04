import React, {
	useState,
	useEffect,
	useCallback,
	useMemo,
	useRef,
} from "react";
import { useOutletContext } from "react-router";
import {
	Plus,
	RefreshCw,
	Search,
	ChevronDown,
	Filter,
	Check,
	SortAsc,
	CheckSquare,
	X,
	Trash2,
	Radio,
	Video,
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
import DetailModal from "@/components/admin/DetailModal";
import Pagination from "@/components/admin/Pagination";
import FormModal from "@/components/admin/FormModal";
import { CategoryForm } from "@/components/admin/AdminForms";

const Categories = () => {
	const { askConfirmation } = useOutletContext();

	const [data, setData] = useState([]);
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

	const [isModalOpen, setIsModalOpen] = useState(false);
	const [editMode, setEditMode] = useState(false);
	const [formData, setFormData] = useState({});
	const [formErrors, setErrors] = useState({});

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
				"categories-fetch";
			const subject =
				"Kategori";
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

			setIsError(
				false,
			);
			// Ensure loading state is set for search indicators
			if (
				isManual ||
				!isAuto
			)
				setLoading(
					true,
				);

			if (
				pendingIndicator !==
				"sort"
			) {
				setIsSortLoading(
					false,
				);
			}

			try {
				const sortKey =
					sortConfig.key;
				const sortDir =
					sortConfig.direction;
				const res =
					await api.get(
						`/admin/categories?sort_key=${sortKey}&sort_dir=${sortDir}&search=${debouncedSearch}`,
						{
							signal,
						},
					);
				setData(
					res.data,
				);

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
				pendingIndicatorRef.current =
					null;
				abortControllerRef.current =
					null;
			}
		},
		[
			sortConfig,
			debouncedSearch,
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
	const { deleteItem, createOrUpdate } =
		useAdminActions(fetchData);

	const handleAction = async (e) => {
		e.preventDefault();
		setErrors({});
		const result =
			await createOrUpdate(
				"categories",
				editMode,
				editMode
					? formData.id
					: null,
				formData,
			);
		if (result.success) {
			setIsModalOpen(
				false,
			);
			setFormData(
				{},
			);
		} else if (result.errors) {
			setErrors(
				result.errors,
			);
		}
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
				await deleteItem(
					"categories",
					id,
				);
			},
			{
				title: "HAPUS KATEGORI INI?",
				message: (
					<>
						Menghapus
						kategori{" "}
						<strong>
							{
								item?.name
							}
						</strong>{" "}
						akan
						menyebabkan{" "}
						<strong>
							seluruh
							pertanyaan
						</strong>{" "}
						di
						dalamnya{" "}
						<strong>
							ikut
							terhapus
							permanen
						</strong>{" "}
						dari
						bank
						soal.
						Data
						ini
						tidak
						dapat
						dipulihkan.
					</>
				),
				confirmText: "YA, HAPUS PERMANEN",
				type: "danger",
			},
		);
	};

	const processedData = useMemo(() => {
		let result = [...data];
		return result;
	}, [data]);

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

	useEffect(() => {
		setCurrentPage(1);
	}, [
		debouncedSearch,
		sortConfig.key,
		sortConfig.direction,
	]);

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
			v: "score_desc",
			l: "Skor Rata-rata Tertinggi",
			d: "desc",
		},
		{
			v: "score_asc",
			l: "Skor Rata-rata Terendah",
			d: "asc",
		},
		{
			v: "count_desc",
			l: "Soal Terbanyak",
			d: "desc",
		},
		{
			v: "count_asc",
			l: "Soal Tersedikit",
			d: "asc",
		},
		{
			v: "name_asc",
			l: "Nama A-Z",
			d: "asc",
		},
		{
			v: "name_desc",
			l: "Nama Z-A",
			d: "desc",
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
				// Gunakan target categories dan debouncedSearch
				const res =
					await api.get(
						`/admin/all-ids?target=categories&search=${debouncedSearch}`,
					);
				setSelectedIds(
					res.data,
				);
				toast.update(
					loadToast,
					{
						render: `${res.data.length} kategori terpilih`,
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

	const handleBulkAction = async () => {
		if (
			selectedIds.length ===
			0
		)
			return;

		askConfirmation(
			async () => {
				const loadToast =
					toast.loading(
						`Sedang menghapus ${selectedIds.length} kategori...`,
					);
				try {
					await api.post(
						"/admin/bulk-action",
						{
							type: "delete",
							target: "categories",
							ids: selectedIds,
						},
					);
					toast.update(
						loadToast,
						{
							render: `Berhasil menghapus ${selectedIds.length} kategori terpilih.`,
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
							render: "Gagal memproses aksi masal.",
							type: "error",
							isLoading: false,
							autoClose: 3000,
						},
					);
				}
			},
			{
				title: `HAPUS ${selectedIds.length} KATEGORI?`,
				message: (
					<>
						Anda
						akan{" "}
						<strong>
							menghapus
							massal
						</strong>{" "}
						<span className="font-semibold text-zinc-900">
							{
								selectedIds.length
							}{" "}
							kategori
						</span>{" "}
						terpilih.
						Seluruh
						soal
						di
						dalam
						kategori-kategori
						tersebut{" "}
						<strong>
							juga
							akan
							ikut
							terhapus
							permanen
						</strong>

						.
					</>
				),
				type: "danger",
				confirmText: "YA, HAPUS SEMUANYA",
			},
		);
	};

	return (
		<div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500">
			<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
				<div>
					<h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">
						Kategori
						Soal
					</h1>
					<p className="text-sm text-zinc-500 mt-1 font-medium">
						Manajemen
						pengelompokan
						pertanyaan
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
								"flex items-center gap-2 px-3 h-10 rounded-lg text-xs font-bold transition-all border shadow-sm enabled:active:scale-95 disabled:cursor-wait",
								isAutoRefresh
									? "bg-red-600 text-white border-red-600"
									: "bg-white text-zinc-400 border-zinc-200 enabled:hover:text-zinc-600",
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
								className={
									loading
										? "animate-spin"
										: ""
								}
							/>
						</Button>
					</Tooltip>
					<Button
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
						disabled={
							loading
						}
						className="h-10 pl-3 pr-5 bg-zinc-900 text-white rounded-lg font-semibold enabled:hover:bg-zinc-800 shadow-sm enabled:active:scale-[0.98] disabled:cursor-wait whitespace-nowrap"
					>
						<Plus
							size={
								18
							}
							className="mr-2"
						/>{" "}
						Tambah
						Kategori
					</Button>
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
							"flex items-center gap-2 px-4 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-fit justify-between cursor-pointer active:scale-95",
							isBulkMode
								? "border-blue-400 text-blue-600 bg-blue-50/50"
								: "border-zinc-200 text-zinc-600 hover:border-zinc-300",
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
								"flex items-center justify-between gap-2 px-4 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-fit cursor-pointer active:scale-95",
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
										className="text-zinc-400"
									/>
								)}
								<span className="whitespace-nowrap">
									{sortOptions.find(
										(
											o,
										) =>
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
														direction: opt.d,
													},
												);
												setIsSortOpen(
													false,
												);
											}}
											className={cn(
												"w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-zinc-50 flex items-center justify-between",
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

					<div className="relative flex-1 min-w-[200px]">
						<Search
							className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
							size={
								16
							}
						/>
						<input
							type="text"
							placeholder="Cari kategori..."
							className="bg-white border border-zinc-200 rounded-xl py-2.5 pl-10 pr-10 text-sm w-full outline-none font-medium shadow-sm focus:border-zinc-400 transition-colors disabled:cursor-wait"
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
							disabled={
								loading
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
									className="p-1 bg-zinc-100 rounded-full text-zinc-500 enabled:hover:bg-zinc-200 transition-all enabled:cursor-pointer"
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
								<button
									onClick={
										handleBulkAction
									}
									className="flex flex-col md:flex-row items-center gap-1 md:gap-2 p-2 md:py-2 md:px-4 bg-white/5 enabled:hover:bg-red-500/20 rounded-lg transition-all group min-w-[60px] md:min-w-0 enabled:cursor-pointer enabled:active:scale-95"
								>
									<Trash2
										size={
											16
										}
										className="md:w-[18px] enabled:group-hover:text-red-400 transition-colors"
									/>
									<span className="text-[9px] md:text-[10px] font-bold uppercase tracking-wider enabled:group-hover:text-red-400 transition-colors whitespace-nowrap">
										Hapus
									</span>
								</button>
								<div className="h-8 md:h-10 w-px bg-zinc-700" />
								<button
									onClick={() =>
										setSelectedIds(
											[],
										)
									}
									className="p-1.5 md:p-2 enabled:hover:bg-white/10 rounded-full transition-all text-zinc-400 enabled:hover:text-white"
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
					activeTab="categories"
					loading={
						loading ||
						isSortLoading
					}
					error={
						isError
					}
					loadingText="Kategori"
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
					onEdit={(
						item,
					) => {
						setSelectedItem(
							item,
						);
						setEditMode(
							true,
						);
						setFormData(
							{
								id: item.id,
								name: item.name,
								description: item.description,
							},
						);
						setErrors(
							{},
						);
						setIsModalOpen(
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
							processedData.length /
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
						processedData.length
					}
				/>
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
				activeTab="categories"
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
					handleAction
				}
			/>

			<DetailModal
				isOpen={
					isDetailModalOpen
				}
				onClose={() =>
					setIsDetailModalOpen(
						false,
					)
				}
				activeTab="categories"
				selectedItem={
					selectedItem
				}
			/>
		</div>
	);
};

export default Categories;

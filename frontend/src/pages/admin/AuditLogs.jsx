import React, {
	useState,
	useEffect,
	useCallback,
	useMemo,
	useRef,
} from "react";
import { useOutletContext, useLocation } from "react-router";
import {
	RefreshCw,
	Search,
	ShieldCheck,
	Inbox,
	Loader2,
	ChevronDown,
	Check,
	SortAsc,
	HelpCircle,
	X,
	Radio,
	Video,
	Filter,
} from "lucide-react";
import { toast } from "react-toastify";

import api from "@/api/axios";
import { cn } from "@/utils/utils";
import { useAutoRefresh } from "@/hooks/useAutoRefresh";
import { Button, Tooltip } from "@/components/ui";
import AdminTable from "@/components/admin/AdminTable";
import Pagination from "@/components/admin/Pagination";

const AuditLogs = () => {
	const { askConfirmation } = useOutletContext();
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
			: 20,
	);
	const [totalItems, setTotalItems] = useState(0);
	const isInitializedRef = useRef(false);
	const abortControllerRef = useRef(null);

	// Filter & Sort States
	const [sortConfig, setSortConfig] = useState({
		key: "created_at",
		direction: "desc",
	});
	const [filterAction, setFilterAction] =
		useState("all");
	const [filterTarget, setFilterTarget] =
		useState("all");

	const [isSortOpen, setIsSortOpen] = useState(false);
	const [isFilterOpen, setIsFilterOpen] =
		useState(false);
	const [isSortLoading, setIsSortLoading] =
		useState(false);
	const [isFilterLoading, setIsFilterLoading] =
		useState(false);
	const pendingIndicatorRef = useRef(null);

	const sortRef = useRef(null);
	const filterRef = useRef(null);
	const location = useLocation();

	useEffect(() => {
		const handler = setTimeout(
			() => {
				setDebouncedSearch(
					searchTerm,
				);
				// Reset ke halaman 1 setiap kali search berubah agar hasil pencarian akurat
				if (
					searchTerm !==
					debouncedSearch
				)
					setCurrentPage(
						1,
					);
			},
			500,
		);
		return () =>
			clearTimeout(
				handler,
			);
	}, [searchTerm, debouncedSearch]);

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
				"audit-logs-fetch";
			const subject =
				"Log Aktivitas";
			const pendingIndicator =
				pendingIndicatorRef.current;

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

				// Build Query Params
				const queryParams =
					new URLSearchParams(
						{
							page: currentPage,
							per_page: itemsPerPage,
							search: debouncedSearch,
							sort_key: sortKey,
							sort_dir: sortDir,
							...(filterAction &&
							filterAction !==
								"all"
								? {
										action: filterAction,
									}
								: {}),
							...(filterTarget &&
							filterTarget !==
								"all"
								? {
										target: filterTarget,
									}
								: {}),
						},
					);

				const res =
					await api.get(
						`/admin/audit-logs?${queryParams.toString()}`,
						{
							signal,
						},
					);
				setData(
					res
						.data
						.data,
				);
				setTotalItems(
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
			sortConfig,
			filterAction,
			filterTarget,
		],
	);

	const {
		isAutoRefresh,
		countdown,
		toggleAutoRefresh,
	} = useAutoRefresh(() => fetchData(false, true));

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

	// Handle Click Outside for Dropdowns
	useEffect(() => {
		const handleClickOutside = (
			event,
		) => {
			if (
				sortRef.current &&
				!sortRef.current.contains(
					event.target,
				)
			)
				setIsSortOpen(
					false,
				);
			if (
				filterRef.current &&
				!filterRef.current.contains(
					event.target,
				)
			)
				setIsFilterOpen(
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

	const sortOptions = [
		{
			value: "created_at",
			label: "Data Terbaru",
			dir: "desc",
		},
		{
			value: "created_at",
			label: "Data Terlama",
			dir: "asc",
		},
		{
			value: "name",
			label: "Admin A-Z",
			dir: "asc",
		},
		{
			value: "name",
			label: "Admin Z-A",
			dir: "desc",
		},
		{
			value: "action",
			label: "Aksi A-Z",
			dir: "asc",
		},
		{
			value: "action",
			label: "Aksi Z-A",
			dir: "desc",
		},
		{
			value: "target",
			label: "Target A-Z",
			dir: "asc",
		},
		{
			value: "target",
			label: "Target Z-A",
			dir: "desc",
		},
	];

	const actionOptions = [
		{
			value: "all",
			label: "Semua Aksi",
		},
		{
			value: "CREATE",
			label: "Menambah Data",
		},
		{
			value: "UPDATE",
			label: "Mengubah Data",
		},
		{
			value: "DELETE",
			label: "Menghapus Data",
		},
		{
			value: "LOGIN",
			label: "Login",
		},
		{
			value: "LOGOUT",
			label: "Logout",
		},
		{
			value: "EXPORT",
			label: "Export Data",
		},
	];

	const targetOptions = [
		{
			value: "all",
			label: "Semua Target",
		},
		{
			value: "Question",
			label: "Soal Ujian",
		},
		{
			value: "Participant",
			label: "Peserta",
		},
		{
			value: "Admin",
			label: "Administrator",
		},
		{
			value: "Settings",
			label: "Pengaturan",
		},
		{
			value: "AccessCode",
			label: "Kode Akses",
		},
	];

	const totalPages = Math.max(
		1,
		Math.ceil(
			totalItems /
				itemsPerPage,
		),
	);

	// Initialize from URL params
	useEffect(() => {
		const params =
			new URLSearchParams(
				location.search,
			);
		if (params.get("search"))
			setSearchTerm(
				params.get(
					"search",
				),
			);
		if (params.get("action"))
			setFilterAction(
				params.get(
					"action",
				),
			);
		if (params.get("target"))
			setFilterTarget(
				params.get(
					"target",
				),
			);
	}, [location.search]);

	return (
		<div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500">
			<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
				<div>
					<h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">
						Audit
						Log
						Aktivitas
					</h1>
					<p className="text-sm text-zinc-500 mt-1 font-medium">
						Rekaman
						jejak
						digital
						aksi
						administrator
					</p>
				</div>
				<div className="flex items-center gap-3">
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
				</div>
			</div>

			<div className="space-y-4">
				<div className="flex flex-row flex-wrap justify-start items-center gap-2 sm:gap-3">
					{/* Sort Dropdown */}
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
								"flex items-center justify-between gap-2 px-3 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-fit enabled:cursor-pointer enabled:active:scale-95",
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
									/>
								)}
								<span className="whitespace-nowrap">
									{sortOptions.find(
										(
											o,
										) =>
											o.value ===
												sortConfig.key &&
											o.dir ===
												sortConfig.direction,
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
											key={`${opt.value}-${opt.dir}`}
											onClick={() => {
												pendingIndicatorRef.current =
													"sort";
												setIsSortLoading(
													true,
												);
												setSortConfig(
													{
														key: opt.value,
														direction: opt.dir,
													},
												);
												setIsSortOpen(
													false,
												);
											}}
											className={cn(
												"w-full text-left px-4 py-2.5 text-sm font-medium enabled:hover:bg-zinc-50 flex items-center justify-between",
												sortConfig.key ===
													opt.value &&
													sortConfig.direction ===
														opt.dir
													? "text-blue-600 bg-blue-50/50"
													: "text-zinc-700",
											)}
										>
											{
												opt.label
											}
											{sortConfig.key ===
												opt.value &&
												sortConfig.direction ===
													opt.dir && (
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

					{/* Filter (Aksi + Target dalam satu dropdown) */}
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
								"flex items-center justify-between gap-2 px-3 py-2.5 bg-white border rounded-xl shadow-sm text-sm font-medium transition-all w-fit enabled:cursor-pointer enabled:active:scale-95",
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
									{filterAction ===
										"all" &&
									filterTarget ===
										"all"
										? "Semua Data"
										: filterAction !==
													"all" &&
											  filterTarget ===
													"all"
											? actionOptions.find(
													(
														o,
													) =>
														o.value ===
														filterAction,
												)
													?.label ||
												"Filter"
											: filterTarget !==
														"all" &&
												  filterAction ===
														"all"
												? targetOptions.find(
														(
															o,
														) =>
															o.value ===
															filterTarget,
													)
														?.label ||
													"Filter"
												: "Filter Aktif"}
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
							<div className="absolute top-full left-0 mt-1 w-64 bg-white border border-zinc-200 rounded-xl shadow-lg z-50 py-2 animate-in fade-in zoom-in-95 duration-100 max-h-80 overflow-y-auto custom-scrollbar">
								<div className="px-3 pb-2 border-b border-zinc-100">
									<span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
										Filter
										Audit
									</span>
								</div>
								<div className="px-2 pt-2">
									<p className="px-2 text-[10px] font-bold text-zinc-400 uppercase mb-1">
										Aksi
									</p>
									<div className="space-y-1">
										{actionOptions.map(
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
														setFilterAction(
															opt.value,
														);
														setCurrentPage(
															1,
														);
													}}
													className={cn(
														"w-full text-left px-3 py-2 rounded-lg text-[13px] font-medium transition-colors flex items-center justify-between",
														filterAction ===
															opt.value
															? "text-blue-600 bg-blue-50/50"
															: "text-zinc-600 hover:bg-zinc-50",
													)}
												>
													{
														opt.label
													}
													{filterAction ===
														opt.value && (
														<Check
															size={
																12
															}
															className="text-blue-600"
														/>
													)}
												</button>
											),
										)}
									</div>
								</div>
								<div className="px-2 pt-3">
									<p className="px-2 text-[10px] font-bold text-zinc-400 uppercase mb-1">
										Target
									</p>
									<div className="space-y-1">
										{targetOptions.map(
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
														setFilterTarget(
															opt.value,
														);
														setCurrentPage(
															1,
														);
													}}
													className={cn(
														"w-full text-left px-3 py-2 rounded-lg text-[13px] font-medium transition-colors flex items-center justify-between",
														filterTarget ===
															opt.value
															? "text-blue-600 bg-blue-50/50"
															: "text-zinc-600 hover:bg-zinc-50",
													)}
												>
													{
														opt.label
													}
													{filterTarget ===
														opt.value && (
														<Check
															size={
																12
															}
															className="text-blue-600"
														/>
													)}
												</button>
											),
										)}
									</div>
								</div>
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
							placeholder="Cari aksi, target, atau admin..."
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
									onClick={() => {
										setSearchTerm(
											"",
										);
										setDebouncedSearch(
											"",
										);
										setCurrentPage(
											1,
										);
									}}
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

				<AdminTable
					activeTab="audit-logs"
					loading={
						loading
					}
					error={
						isError
					}
					loadingText="Log Aktivitas"
					data={
						data
					}
					currentPage={
						currentPage
					}
					itemsPerPage={
						itemsPerPage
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
						totalItems
					}
				/>
			</div>
		</div>
	);
};

export default AuditLogs;

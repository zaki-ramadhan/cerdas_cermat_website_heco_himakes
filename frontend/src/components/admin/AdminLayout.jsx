import React, { useState, useEffect, useCallback, useRef } from "react";
import { Outlet, useNavigate, useLocation } from "react-router";
import {
	Menu,
	Loader2,
	Bell,
	X,
	CheckCheck,
	Info,
	Search,
	ShieldAlert,
	ChevronDown,
	ChevronUp,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "react-toastify";
import { formatDistanceToNow, format } from "date-fns";
import { id } from "date-fns/locale";
import DOMPurify from "dompurify";

import api from "@/api/axios";
import { useAuth } from "@/context/AuthContext";
import { cn, renderMath } from "@/utils/utils";
import { Button, Tooltip } from "@/components/ui";
import AdminSidebar from "@/components/admin/AdminSidebar";
import ConfirmModal from "@/components/ConfirmModal";

const AdminLayout = () => {
	const { user, logout } = useAuth();
	const navigate = useNavigate();
	const location = useLocation();

	const [isSidebarCollapsed, setIsSidebarCollapsed] =
		useState(true);
	const [isMobileSidebarOpen, setIsMobileSidebarOpen] =
		useState(false);
	const [isConfirmOpen, setIsConfirmOpen] =
		useState(false);
	const [confirmAction, setConfirmAction] =
		useState(null);
	const [confirmConfig, setConfirmConfig] = useState({
		title: "",
		message: "",
		type: "danger",
	});
	const [loggingOut, setLoggingOut] = useState(false);

	const [hasActiveTask, setHasActiveTask] =
		useState(false);
	const [activeJobsCount, setActiveJobsCount] =
		useState(0);
	const [isTaskAlertVisible, setIsTaskAlertVisible] =
		useState(true);
	const [showSuccessAlert, setShowSuccessAlert] =
		useState(false);

	// New state for long info messages
	const [showInfoAlert, setShowInfoAlert] =
		useState(false);
	const [infoMessage, setInfoMessage] = useState("");

	// Global Search State
	const [searchQuery, setSearchSearchQuery] =
		useState("");
	const [searchResults, setSearchResults] =
		useState(null);
	const [isSearching, setIsSearching] = useState(false);
	const [showSearchResults, setShowSearchResults] =
		useState(false);
	const searchRef = useRef(null);

	// Notifications State
	const [notifications, setNotifications] = useState(
		[],
	);
	const [unreadCount, setUnreadCount] = useState(0);
	const [showNotifPanel, setShowNotifPanel] =
		useState(false);
	const [expandUnread, setExpandUnread] =
		useState(false);
	const [expandRead, setExpandRead] = useState(false);
	const notifRef = useRef(null);
	const lastNotifiedIdRef = useRef(null); // Melacak ID notifikasi terakhir yang dimunculkan toast

	useEffect(() => {
		if (
			showSearchResults &&
			searchResults
				?.questions
				?.length >
				0 &&
			searchRef.current
		) {
			renderMath(
				searchRef.current,
			);
		}
	}, [showSearchResults, searchResults]);

	const activeTab =
		location.pathname
			.split(
				"/",
			)
			.pop() ||
		"dashboard";

	// Bersihkan notifikasi (toast) saat MENINGGALKAN halaman/rute
	useEffect(() => {
		return () => {
			toast.dismiss();
		};
	}, [location.pathname]);

	// Reset expand states when panel opens
	useEffect(() => {
		if (showNotifPanel) {
			setExpandUnread(
				false,
			);
			setExpandRead(
				false,
			);
		}
	}, [showNotifPanel]);

	const [isNotifLoading, setIsNotifLoading] =
		useState(false);

	const fetchNotifications = useCallback(async () => {
		try {
			const res =
				await api.get(
					"/admin/notifications",
				);
			const newItems =
				res
					.data
					.items ||
				[];
			setNotifications(
				newItems,
			);
			setUnreadCount(
				res
					.data
					.unread_count ||
					0,
			);

			// HEARTBEAT
			if (
				localStorage.getItem(
					"token",
				)
			) {
				api.post(
					"/admin/ping",
				).catch(
					() => {},
				);
			}

			// LOGIKA REAL-TIME TOAST ALERT
			if (
				newItems.length >
				0
			) {
				const latest =
					newItems[0];
				if (
					latest.id !==
						lastNotifiedIdRef.current &&
					!latest.is_read &&
					latest.type ===
						"violation"
				) {
					toast.error(
						<div
							className="text-left cursor-pointer"
							onClick={() => {
								navigate(
									latest.url,
								);
								toast.dismiss();
							}}
						>
							<p className="font-bold text-xs uppercase tracking-wider mb-1 text-red-600 flex items-center gap-1.5">
								<ShieldAlert
									size={
										12
									}
								/>{" "}
								Pelanggaran
								Baru!
							</p>
							<div
								className="text-sm font-medium text-zinc-800 leading-snug"
								dangerouslySetInnerHTML={{
									__html: latest.message,
								}}
							/>
							<p className="text-[10px] text-zinc-400 mt-1 font-bold uppercase tracking-tighter">
								Klik
								untuk
								periksa
								detail
							</p>
						</div>,
						{
							position: "bottom-right",
							autoClose: 8000,
							icon: false,
							className: "border-l-4 border-red-600 shadow-xl",
						},
					);
				}
				lastNotifiedIdRef.current =
					latest.id;
			}
		} catch (err) {
			if (
				err
					.response
					?.status !==
					401 &&
				err
					.response
					?.status !==
					403
			)
				console.error(
					"Failed to fetch notifications",
				);
		}
	}, [navigate]);

	const markAllAsRead = async () => {
		// OPTIMISTIC UPDATE: Langsung HAPUS semua notifikasi dari tampilan
		// Bukan hanya tandai sebagai dibaca, tapi HILANGKAN dari list
		setUnreadCount(0);
		setNotifications([]); // CLEAR semua notifikasi dari tampilan

		setIsNotifLoading(true);
		try {
			// Kirim request ke background untuk update cache di server
			await api.post(
				"/admin/notifications/read",
			);
			// Backend akan menyimpan watermark, sehingga notifikasi LAMA tidak akan muncul lagi
			// Hanya notifikasi BARU (setelah watermark) yang akan muncul
			toast.success(
				"Semua notifikasi dibersihkan",
				{
					position: "top-center",
					autoClose: 1500,
				},
			);
		} catch (err) {
			console.error(
				err,
			);
			// Jika gagal, notifikasi tetap hilang dari tampilan (silent fail untuk UX lebih baik)
		} finally {
			setIsNotifLoading(
				false,
			);
		}
	};

	useEffect(() => {
		if (user) {
			fetchNotifications();
			// PENTING: Polling dihapus karena menyebabkan auto-refresh terus-menerus
			// Notifikasi akan di-refresh hanya saat user membuka panel atau manual refresh
		}
	}, [user]); // eslint-disable-line react-hooks/exhaustive-deps
	// CRITICAL: fetchNotifications NOT in deps - causes re-fetch loop!

	// Optimized Global Search with AbortController & Reduced Debounce
	useEffect(() => {
		// 1. Reset results if query is too short
		if (
			searchQuery.length <
			3
		) {
			setSearchResults(
				null,
			);
			setIsSearching(
				false,
			);
			return;
		}

		// 2. Setup AbortController to cancel stale requests
		const controller =
			new AbortController();
		const signal =
			controller.signal;

		// 3. Debounce Logic (300ms is snappier than 500ms)
		const handler = setTimeout(
			async () => {
				setIsSearching(
					true,
				);
				try {
					const [
						pRes,
						qRes,
					] =
						await Promise.all(
							[
								api.get(
									`/admin/participants?search=${searchQuery}&per_page=5`,
									{
										signal,
									},
								),
								api.get(
									`/admin/questions?search=${searchQuery}&per_page=5`,
									{
										signal,
									},
								),
							],
						);

					// Only update state if the request wasn't cancelled
					if (
						!signal.aborted
					) {
						setSearchResults(
							{
								participants:
									pRes
										.data
										.data ||
									[],
								questions:
									qRes
										.data
										.data ||
									[],
							},
						);
						setShowSearchResults(
							true,
						);
					}
				} catch (err) {
					// Ignore errors caused by cancellation
					if (
						err.name !==
							"CanceledError" &&
						err.code !==
							"ERR_CANCELED"
					) {
						console.error(
							"Search failed:",
							err,
						);
					}
				} finally {
					if (
						!signal.aborted
					) {
						setIsSearching(
							false,
						);
					}
				}
			},
			300,
		);

		// 4. Cleanup: Clear timeout and abort previous request on every keystroke
		return () => {
			clearTimeout(
				handler,
			);
			controller.abort();
		};
	}, [searchQuery]);

	const handleKeyDown = useCallback((e) => {
		if (e.key === "Escape") {
			setShowSearchResults(
				false,
			);
			setShowNotifPanel(
				false,
			);

			// Global Blur: Lepaskan fokus dari Input, Select, atau Textarea manapun
			const activeTag =
				document.activeElement?.tagName?.toLowerCase();
			if (
				[
					"input",
					"select",
					"textarea",
				].includes(
					activeTag,
				)
			) {
				document.activeElement.blur();
			}
		}
	}, []);

	useEffect(() => {
		const handleClickOutside = (
			e,
		) => {
			if (
				searchRef.current &&
				!searchRef.current.contains(
					e.target,
				)
			) {
				setShowSearchResults(
					false,
				);
			}
			if (
				notifRef.current &&
				!notifRef.current.contains(
					e.target,
				)
			) {
				setShowNotifPanel(
					false,
				);
			}
		};

		document.addEventListener(
			"keydown",
			handleKeyDown,
		);
		document.addEventListener(
			"mousedown",
			handleClickOutside,
		);

		return () => {
			document.removeEventListener(
				"keydown",
				handleKeyDown,
			);
			document.removeEventListener(
				"mousedown",
				handleClickOutside,
			);
		};
	}, [handleKeyDown]);

	const checkQueueStatus = useCallback(async () => {
		try {
			const res =
				await api.get(
					"/admin/queue-status",
				);
			const isActive =
				res
					.data
					.active_jobs >
				0;
			if (
				hasActiveTask &&
				!isActive
			) {
				setShowSuccessAlert(
					true,
				);
				setIsTaskAlertVisible(
					false,
				);
				setTimeout(
					() =>
						setShowSuccessAlert(
							false,
						),
					10000,
				);
			}
			if (
				isActive &&
				!hasActiveTask
			) {
				setIsTaskAlertVisible(
					true,
				);
				setShowSuccessAlert(
					false,
				);
			}
			setHasActiveTask(
				isActive,
			);
			setActiveJobsCount(
				res
					.data
					.active_jobs,
			);
		} catch (err) {
			if (
				err
					.response
					?.status !==
					401 &&
				err
					.response
					?.status !==
					403
			) {
				console.error(
					"Failed to fetch queue status",
				);
			}
		}
	}, [hasActiveTask]);

	const showProcessInfo = (msg) => {
		setInfoMessage(msg);
		setShowInfoAlert(true);
		setTimeout(
			() =>
				setShowInfoAlert(
					false,
				),
			12000,
		);
	};

	useEffect(() => {
		checkQueueStatus();
		const interval =
			setInterval(
				checkQueueStatus,
				3000,
			);
		return () =>
			clearInterval(
				interval,
			);
	}, [checkQueueStatus]);

	const handleLogout = async () => {
		setLoggingOut(true);
		await logout();
		setLoggingOut(false);
		navigate("/login");
	};

	const askConfirmation = (action, config) => {
		setConfirmAction(
			() =>
				action,
		);
		setConfirmConfig(config);
		setIsConfirmOpen(true);
	};

	const handleCopy = (text, label = "Teks") => {
		navigator.clipboard.writeText(
			text,
		);
		toast.success(
			<div className="text-left text-sm font-medium">
				{
					label
				}{" "}
				berhasil
				disalin!
				<br />
				Tersimpan
				di
				clipboard
				sistem.
			</div>,
			{
				position: "top-center",
				autoClose: 2000,
			},
		);
	};

	return (
		<div className="flex h-screen bg-white text-zinc-900 font-sans antialiased overflow-hidden">
			<AdminSidebar
				activeTab={
					activeTab ===
					"admin"
						? "dashboard"
						: activeTab
				}
				setActiveTab={(
					tab,
				) =>
					navigate(
						tab ===
							"dashboard"
							? "/admin"
							: `/admin/${tab}`,
					)
				}
				isCollapsed={
					isSidebarCollapsed
				}
				setIsCollapsed={
					setIsSidebarCollapsed
				}
				user={
					user
				}
				loggingOut={
					loggingOut
				}
				hasActiveTask={
					hasActiveTask
				}
				onLogout={() =>
					askConfirmation(
						handleLogout,
						{
							title: "Konfirmasi Keluar",
							message: "Apakah Anda yakin ingin mengakhiri sesi ini? Sesi administrasi Anda akan segera ditutup untuk menjaga keamanan data.",
							type: "danger",
							confirmText: "Ya, Keluar Sesi",
						},
					)
				}
				isMobileOpen={
					isMobileSidebarOpen
				}
				setIsMobileOpen={
					setIsMobileSidebarOpen
				}
			/>

			<div className="flex-1 flex flex-col min-w-0 relative bg-[#F4F4F5]">
				<header className="h-16 border-b border-zinc-200 px-4 md:px-8 flex items-center justify-between bg-white shrink-0 z-40">
					<div className="flex items-center gap-4 flex-1">
						<button
							onClick={() =>
								navigate(
									"/admin",
								)
							}
							className="flex items-center gap-3 active:scale-95 transition-transform cursor-pointer md:hidden"
						>
							<img
								src="/LOGO HIMAKES.PNG"
								alt="Logo"
								className="w-8 h-8 object-contain"
							/>
						</button>

						<div
							className="relative max-w-md w-full hidden md:block"
							ref={
								searchRef
							}
						>
							<div className="relative group">
								<Search
									className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
									size={
										16
									}
								/>
								<input
									type="text"
									placeholder="Cari peserta atau soal..."
									className="w-full bg-white border border-zinc-300 focus:border-zinc-500 focus:ring-4 focus:ring-zinc-500/5 rounded-xl py-2.5 pl-10 pr-12 text-xs font-medium outline-none transition-all shadow-sm"
									value={
										searchQuery
									}
									onChange={(
										e,
									) => {
										setSearchSearchQuery(
											e
												.target
												.value,
										);
										if (
											e
												.target
												.value
												.length >
											0
										)
											setShowSearchResults(
												true,
											);
									}}
									onFocus={() =>
										searchQuery.length >
											0 &&
										setShowSearchResults(
											true,
										)
									}
								/>
								<div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
									{isSearching ? (
										<Loader2
											size={
												14
											}
											className="animate-spin text-blue-500"
										/>
									) : (
										searchQuery && (
											<button
												onClick={() => {
													setSearchSearchQuery(
														"",
													);
													setSearchResults(
														null,
													);
												}}
												className="p-1 hover:bg-zinc-100 rounded-full text-zinc-400 hover:text-zinc-600 transition-colors cursor-pointer"
											>
												<X
													size={
														14
													}
												/>
											</button>
										)
									)}
								</div>
							</div>

							<AnimatePresence>
								{showSearchResults &&
									searchQuery.length >
										0 && (
										<motion.div
											initial={{
												opacity: 0,
												y: 10,
											}}
											animate={{
												opacity: 1,
												y: 0,
											}}
											exit={{
												opacity: 0,
												y: 10,
											}}
											className="absolute top-full left-0 mt-2 w-full bg-white border border-zinc-200 shadow-md rounded-2xl overflow-hidden py-2 z-50 max-h-[60vh] overflow-y-auto custom-scrollbar"
										>
											{searchQuery.length <
											3 ? (
												<div className="px-4 py-8 text-center">
													<div className="w-14 h-14 bg-zinc-100 rounded-full flex items-center justify-center mx-auto mb-4 text-zinc-400 border border-zinc-200/50">
														<Search
															size={
																24
															}
														/>
													</div>
													<p className="text-sm font-bold text-zinc-700">
														Lanjutkan
														Mengetik...
													</p>
													<p className="text-xs text-zinc-500 mt-1.5">
														Masukkan
														minimal
														3
														karakter
														untuk
														mencari.
													</p>
												</div>
											) : !searchResults ? (
												<div className="py-8 flex justify-center">
													<Loader2
														size={
															24
														}
														className="animate-spin text-zinc-300"
													/>
												</div>
											) : (
												<>
													{searchResults
														.participants
														.length ===
														0 &&
													searchResults
														.questions
														.length ===
														0 ? (
														<div className="px-4 py-10 text-center">
															<div className="w-12 h-12 bg-zinc-50 rounded-full flex items-center justify-center mx-auto mb-3 border border-zinc-100">
																<Search
																	size={
																		20
																	}
																	className="text-zinc-300"
																/>
															</div>
															<p className="text-xs text-zinc-500 font-bold">
																Tidak
																ada
																hasil
																yang
																cocok.
															</p>
															<p className="text-[10px] text-zinc-400 mt-1 uppercase tracking-tight">
																Coba
																gunakan
																kata
																kunci
																lain
															</p>
														</div>
													) : (
														<>
															{searchResults
																.participants
																.length >
																0 && (
																<div className="px-2 pb-2">
																	<p className="px-3 py-1.5 text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
																		Peserta
																	</p>
																	{searchResults.participants.map(
																		(
																			p,
																		) => (
																			<button
																				key={
																					p.id
																				}
																				onClick={() => {
																					navigate(
																						"/admin/participants",
																						{
																							state: {
																								selectedItem: p,
																							},
																						},
																					);
																					setShowSearchResults(
																						false,
																					);
																					setSearchSearchQuery(
																						"",
																					);
																				}}
																				className="w-full flex items-center gap-3 px-3 py-2 hover:bg-zinc-50 rounded-lg text-left transition-colors cursor-pointer group"
																			>
																				<div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 font-bold text-[10px] shrink-0">
																					{p.name?.charAt(
																						0,
																					)}
																				</div>
																				<div className="min-w-0">
																					<p className="text-xs font-bold text-zinc-900 truncate">
																						{
																							p.name
																						}
																					</p>
																					<p className="text-[10px] text-zinc-500 truncate">
																						{
																							p.email
																						}
																					</p>
																				</div>
																			</button>
																		),
																	)}
																</div>
															)}
															{searchResults
																.questions
																.length >
																0 && (
																<div
																	className={cn(
																		"px-2 pt-2 pb-1",
																		searchResults
																			.participants
																			.length >
																			0
																			? "mt-1 border-t border-zinc-100"
																			: "",
																	)}
																>
																	<p className="px-3 py-1.5 text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
																		Soal
																	</p>
																	{searchResults.questions.map(
																		(
																			q,
																		) => (
																			<button
																				key={
																					q.id
																				}
																				onClick={() => {
																					navigate(
																						"/admin/questions",
																					);
																					setShowSearchResults(
																						false,
																					);
																					setSearchSearchQuery(
																						"",
																					);
																				}}
																				className="w-full flex items-center gap-3 px-3 py-2 hover:bg-zinc-50 rounded-lg text-left transition-colors cursor-pointer group"
																			>
																				<div className="w-8 h-8 rounded-lg bg-zinc-100 flex items-center justify-center text-zinc-500 font-bold text-[10px] shrink-0">
																					Q
																				</div>
																				<div className="min-w-0">
																					<p
																						className="text-xs font-bold text-zinc-900 line-clamp-1"
																						dangerouslySetInnerHTML={{
																							__html: q.question_text,
																						}}
																					/>
																					<p className="text-[10px] text-zinc-500 uppercase font-bold">
																						{q
																							.category
																							?.name ||
																							"UMUM"}
																					</p>
																				</div>
																			</button>
																		),
																	)}
																</div>
															)}
														</>
													)}
												</>
											)}
										</motion.div>
									)}
							</AnimatePresence>
						</div>
					</div>

					<div className="flex items-center gap-2">
						<div
							className="relative"
							ref={
								notifRef
							}
						>
							<button
								onClick={() =>
									setShowNotifPanel(
										!showNotifPanel,
									)
								}
								className={cn(
									"w-10 h-10 flex items-center justify-center rounded-xl transition-all cursor-pointer relative group z-10",
									showNotifPanel
										? "bg-zinc-100 text-zinc-900 shadow-inner"
										: "text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100",
								)}
							>
								<Tooltip
									content="Notifikasi Sistem"
									side="bottom"
								>
									<div className="flex items-center justify-center w-full h-full relative">
										<Bell
											size={
												20
											}
											className={cn(
												"transition-transform group-active:scale-90",
												showNotifPanel &&
													"fill-current",
											)}
										/>
										{unreadCount >
											0 && (
											<span className="absolute top-0 right-0 min-w-[18px] h-4.5 px-1.5 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center border-2 border-white animate-in zoom-in duration-300 shadow-sm translate-x-1 -translate-y-1">
												{unreadCount >
												9
													? "9+"
													: unreadCount}
											</span>
										)}
									</div>
								</Tooltip>
							</button>

							<AnimatePresence>
								{showNotifPanel && (
									<>
										<motion.div
											initial={{
												opacity: 0,
											}}
											animate={{
												opacity: 1,
											}}
											exit={{
												opacity: 0,
											}}
											onClick={() =>
												setShowNotifPanel(
													false,
												)
											}
											className="fixed inset-0 bg-zinc-900/20 backdrop-blur-[2px] z-40 md:hidden"
										/>
										<motion.div
											initial={{
												opacity: 0,
												y: 10,
												scale: 0.95,
											}}
											animate={{
												opacity: 1,
												y: 0,
												scale: 1,
											}}
											exit={{
												opacity: 0,
												y: 10,
												scale: 0.95,
											}}
											className="fixed md:absolute top-20 md:top-full left-auto right-4 w-[280px] md:w-80 bg-white border border-zinc-200 shadow-md rounded-2xl overflow-hidden z-50 origin-top md:origin-top-right"
										>
											<div className="px-5 py-3 md:px-4 md:py-2.5 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50 relative z-20">
												<div className="flex items-center gap-2">
													<h4 className="text-sm md:text-xs font-bold text-zinc-900 uppercase tracking-tight">
														Pusat
														Notifikasi
													</h4>
													{isNotifLoading && (
														<Loader2
															size={
																12
															}
															className="animate-spin text-zinc-400"
														/>
													)}
												</div>
												{unreadCount >
													0 && (
													<button
														onClick={(
															e,
														) => {
															e.stopPropagation();
															markAllAsRead();
														}}
														disabled={
															isNotifLoading
														}
														className="text-xs md:text-[11px] font-semibold text-blue-600 hover:text-blue-700 cursor-pointer p-1 relative z-30 disabled:opacity-50"
													>
														Tandai
														Semua
														Dibaca
													</button>
												)}
											</div>
											<div className="max-h-[60vh] md:max-h-[400px] overflow-y-auto custom-scrollbar bg-white">
												{notifications.length ===
												0 ? (
													<div className="p-14 md:p-10 text-center">
														<div className="w-16 h-16 md:w-12 md:h-12 bg-zinc-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-zinc-100">
															<Bell
																size={
																	20
																}
																className="text-zinc-200"
															/>
														</div>
														<p className="text-base md:text-sm font-bold text-zinc-900">
															Kotak
															Masuk
															Kosong
														</p>
														<p className="text-sm md:text-xs text-zinc-500 font-medium px-4">
															Belum
															ada
															aktivitas
															terbaru.
														</p>
														<p className="text-[10px] text-zinc-400 font-medium px-6 mt-2">
															ℹ️
															Notifikasi
															otomatis
															dihapus
															setelah
															24
															jam
														</p>
													</div>
												) : (
													<div className="divide-y divide-zinc-50">
														{/* SECTION: UNREAD */}
														{notifications.some(
															(
																n,
															) =>
																!n.is_read,
														) && (
															<div className="bg-blue-50/5">
																<div className="px-5 py-2 md:px-4 md:py-1.5 bg-blue-50/30 border-b border-blue-100/50 sticky top-0 z-10 backdrop-blur-md">
																	<p className="text-xs md:text-[10px] font-bold text-blue-600 uppercase tracking-tight">
																		Terbaru
																		(
																		{
																			notifications.filter(
																				(
																					n,
																				) =>
																					!n.is_read,
																			)
																				.length
																		}

																		)
																	</p>
																</div>
																{(expandUnread
																	? notifications.filter(
																			(
																				n,
																			) =>
																				!n.is_read,
																		)
																	: notifications
																			.filter(
																				(
																					n,
																				) =>
																					!n.is_read,
																			)
																			.slice(
																				0,
																				3,
																			)
																).map(
																	(
																		n,
																	) => (
																		<div
																			key={
																				n.id
																			}
																			onClick={() => {
																				markAllAsRead();
																				setShowNotifPanel(
																					false,
																				);
																				navigate(
																					n.url,
																				);
																			}}
																			className="p-5 md:p-4 transition-all flex gap-4 md:gap-3 items-start group cursor-pointer relative hover:bg-blue-50/40"
																		>
																			<div
																				className={cn(
																					"w-10 h-10 md:w-9 md:h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 shadow-sm",
																					n.type ===
																						"violation"
																						? "bg-red-50 text-red-500"
																						: "bg-blue-50 text-blue-500",
																				)}
																			>
																				{n.type ===
																				"violation" ? (
																					<ShieldAlert
																						size={
																							18
																						}
																						className="md:w-3.5 md:h-3.5"
																					/>
																				) : (
																					<Info
																						size={
																							18
																						}
																						className="md:w-3.5 md:h-3.5"
																					/>
																				)}
																			</div>
																			<div className="min-w-0 flex-1">
																				<div className="flex justify-between items-start gap-3 mb-1">
																					<p className="text-sm md:text-xs font-bold text-zinc-900 leading-snug truncate">
																						{
																							n.title
																						}
																					</p>
																					<span className="text-[10px] font-medium text-zinc-400 whitespace-nowrap px-1.5 py-0.5">
																						{n.time
																							? formatDistanceToNow(
																									new Date(
																										n.time,
																									),
																									{
																										addSuffix: true,
																										locale: id,
																									},
																								).replace(
																									"sekitar ",
																									"",
																								)
																							: ""}
																					</span>
																				</div>
																				<p
																					className="text-sm md:text-[11px] text-zinc-600 leading-relaxed line-clamp-3 mb-1.5"
																					dangerouslySetInnerHTML={{
																						__html: DOMPurify.sanitize(
																							n.message,
																						),
																					}}
																				/>
																				<p className="text-[10px] font-medium text-zinc-400 uppercase">
																					{n.time
																						? format(
																								new Date(
																									n.time,
																								),
																								"d MMM yyyy • HH:mm",
																								{
																									locale: id,
																								},
																							)
																						: "-"}
																				</p>
																			</div>
																		</div>
																	),
																)}
																{notifications.filter(
																	(
																		n,
																	) =>
																		!n.is_read,
																)
																	.length >
																	3 && (
																	<button
																		onClick={() =>
																			setExpandUnread(
																				!expandUnread,
																			)
																		}
																		className="w-full py-2.5 md:py-2 text-[10px] font-bold text-blue-500 hover:text-blue-600 bg-blue-50/30 hover:bg-blue-50/50 transition-colors uppercase tracking-widest border-t border-blue-100/30 flex items-center justify-center gap-2"
																	>
																		{expandUnread ? (
																			<>
																				Sembunyikan{" "}
																				<ChevronUp
																					size={
																						12
																					}
																				/>
																			</>
																		) : (
																			<>
																				Lihat{" "}
																				{notifications.filter(
																					(
																						n,
																					) =>
																						!n.is_read,
																				)
																					.length -
																					3}{" "}
																				Lainnya{" "}
																				<ChevronDown
																					size={
																						12
																					}
																				/>
																			</>
																		)}
																	</button>
																)}
															</div>
														)}
														{/* SECTION: READ */}
														{notifications.some(
															(
																n,
															) =>
																n.is_read,
														) && (
															<div
																className={
																	notifications.some(
																		(
																			n,
																		) =>
																			!n.is_read,
																	)
																		? "border-t-4 border-zinc-100"
																		: ""
																}
															>
																<div className="px-5 py-2 md:px-4 md:py-1.5 bg-zinc-50 border-b border-zinc-100 sticky top-0 z-10">
																	<p className="text-xs md:text-[10px] font-bold text-zinc-400 uppercase tracking-tight">
																		Sudah
																		Dibaca
																		(
																		{
																			notifications.filter(
																				(
																					n,
																				) =>
																					n.is_read,
																			)
																				.length
																		}

																		)
																	</p>
																</div>
																{(expandRead
																	? notifications.filter(
																			(
																				n,
																			) =>
																				n.is_read,
																		)
																	: notifications
																			.filter(
																				(
																					n,
																				) =>
																					n.is_read,
																			)
																			.slice(
																				0,
																				3,
																			)
																).map(
																	(
																		n,
																	) => (
																		<div
																			key={
																				n.id
																			}
																			onClick={() => {
																				setShowNotifPanel(
																					false,
																				);
																				navigate(
																					n.url,
																				);
																			}}
																			className="p-5 md:p-4 transition-all flex gap-4 md:gap-3 items-start group relative hover:bg-zinc-50 cursor-pointer"
																		>
																			<div className="w-10 h-10 md:w-9 md:h-9 rounded-xl bg-zinc-100 text-zinc-400 flex items-center justify-center shrink-0 mt-0.5 grayscale opacity-60">
																				{n.type ===
																				"violation" ? (
																					<ShieldAlert
																						size={
																							18
																						}
																						className="md:w-3.5 md:h-3.5"
																					/>
																				) : (
																					<Info
																						size={
																							18
																						}
																						className="md:w-3.5 md:h-3.5"
																					/>
																				)}
																			</div>
																			<div className="min-w-0 flex-1">
																				<div className="flex justify-between items-start gap-3 mb-1">
																					<p className="text-sm md:text-xs font-semibold text-zinc-500 leading-snug truncate">
																						{
																							n.title
																						}
																					</p>
																					<span className="text-[10px] font-medium text-zinc-400 whitespace-nowrap px-1.5 py-0.5">
																						{n.time
																							? formatDistanceToNow(
																									new Date(
																										n.time,
																									),
																									{
																										addSuffix: true,
																										locale: id,
																									},
																								).replace(
																									"sekitar ",
																									"",
																								)
																							: ""}
																					</span>
																				</div>
																				<p
																					className="text-sm md:text-[11px] text-zinc-400 leading-relaxed line-clamp-2 mb-1.5"
																					dangerouslySetInnerHTML={{
																						__html: DOMPurify.sanitize(
																							n.message,
																						),
																					}}
																				/>
																				<p className="text-[10px] font-medium text-zinc-300 uppercase">
																					{n.time
																						? format(
																								new Date(
																									n.time,
																								),
																								"d MMM yyyy • HH:mm",
																								{
																									locale: id,
																								},
																							)
																						: "-"}
																				</p>
																			</div>
																		</div>
																	),
																)}
																{notifications.filter(
																	(
																		n,
																	) =>
																		n.is_read,
																)
																	.length >
																	3 && (
																	<button
																		onClick={() =>
																			setExpandRead(
																				!expandRead,
																			)
																		}
																		className="w-full py-2.5 md:py-2 text-[10px] font-bold text-zinc-400 hover:text-zinc-600 bg-zinc-50/50 hover:bg-zinc-50 transition-colors uppercase tracking-widest border-t border-zinc-100 flex items-center justify-center gap-2"
																	>
																		{expandRead ? (
																			<>
																				Sembunyikan{" "}
																				<ChevronUp
																					size={
																						12
																					}
																				/>
																			</>
																		) : (
																			<>
																				Lihat{" "}
																				{notifications.filter(
																					(
																						n,
																					) =>
																						n.is_read,
																				)
																					.length -
																					3}{" "}
																				Lainnya{" "}
																				<ChevronDown
																					size={
																						12
																					}
																				/>
																			</>
																		)}
																	</button>
																)}
															</div>
														)}
													</div>
												)}
											</div>
											<div className="px-4 py-2.5 md:py-2 bg-zinc-50/50 border-t border-zinc-300">
												<button
													onClick={() =>
														setNotifications(
															[],
														)
													}
													className="w-full text-xs md:text-[11px] font-bold text-zinc-400 hover:text-zinc-600 uppercase py-2 transition-all cursor-pointer active:scale-95 text-center"
												>
													Bersihkan
													Notifikasi
												</button>
											</div>
										</motion.div>
									</>
								)}
							</AnimatePresence>
						</div>

						<Button
							variant="outline"
							size="icon"
							onClick={() =>
								setIsMobileSidebarOpen(
									true,
								)
							}
							className="md:hidden"
						>
							<Menu
								size={
									20
								}
							/>
						</Button>
					</div>
				</header>

				<main className="flex-1 overflow-y-auto p-6 md:p-10 scroll-smooth">
					<Outlet
						context={{
							user,
							askConfirmation,
							hasActiveTask,
							activeJobsCount,
							showProcessInfo,
							handleCopy,
							checkQueueStatus,
						}}
					/>
				</main>

				<div className="fixed bottom-4 inset-x-0 md:inset-x-auto md:right-4 z-[60] flex flex-col items-center md:items-end gap-3 select-none pointer-events-none px-4">
					<AnimatePresence mode="popLayout">
						{showInfoAlert && (
							<motion.div
								initial={{
									y: 20,
									opacity: 0,
								}}
								animate={{
									y: 0,
									opacity: 1,
								}}
								exit={{
									y: 20,
									opacity: 0,
								}}
								className="pointer-events-auto w-full max-w-sm"
							>
								<div className="bg-zinc-900 text-white border border-zinc-800 shadow-2xl rounded-2xl p-5 flex items-start gap-4 overflow-hidden relative group">
									<button
										onClick={() =>
											setShowInfoAlert(
												false,
											)
										}
										className="absolute top-2 right-2 p-1 text-zinc-500 hover:text-white rounded-full transition-all cursor-pointer"
									>
										<X
											size={
												14
											}
										/>
									</button>
									<div className="h-10 w-10 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 border border-zinc-700 shrink-0">
										<Info
											size={
												20
											}
										/>
									</div>
									<div className="flex-1 pr-2 text-left">
										<p className="text-[13px] font-bold text-white tracking-tight leading-none">
											Informasi
											Proses
										</p>
										<p className="text-[11px] text-zinc-400 font-medium mt-2 leading-relaxed">
											{
												infoMessage
											}
										</p>
									</div>
								</div>
							</motion.div>
						)}
						{hasActiveTask &&
							isTaskAlertVisible && (
								<motion.div
									initial={{
										y: 20,
										opacity: 0,
									}}
									animate={{
										y: 0,
										opacity: 1,
									}}
									exit={{
										y: 20,
										opacity: 0,
									}}
									className="pointer-events-auto w-full max-w-xs mx-auto md:mr-0"
								>
									<div className="bg-white/95 backdrop-blur-md border border-zinc-200 shadow-2xl rounded-2xl p-5 flex items-center gap-4 overflow-hidden relative group">
										<button
											onClick={() =>
												setIsTaskAlertVisible(
													false,
												)
											}
											className="absolute top-2 right-2 p-1 text-zinc-400 hover:text-zinc-900 rounded-full opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
										>
											<X
												size={
													14
												}
											/>
										</button>
										<div className="h-10 w-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 border border-blue-100 shrink-0">
											<Loader2
												size={
													20
												}
												className="animate-spin"
											/>
										</div>
										<div className="flex-1 text-left">
											<p className="text-[13px] font-bold text-zinc-900 tracking-tight leading-none">
												Mengirim
												Laporan...
											</p>
											<p className="text-[11px] text-zinc-500 font-medium mt-2 leading-relaxed">
												{
													activeJobsCount
												}{" "}
												email
												tersisa
												di
												antrean.
											</p>
										</div>
									</div>
								</motion.div>
							)}
						{showSuccessAlert && (
							<motion.div
								initial={{
									y: 20,
									opacity: 0,
								}}
								animate={{
									y: 0,
									opacity: 1,
								}}
								exit={{
									y: 20,
									opacity: 0,
								}}
								className="pointer-events-auto w-full max-w-xs mx-auto md:mr-0"
							>
								<div className="bg-white/95 backdrop-blur-md border border-emerald-100 shadow-2xl rounded-2xl p-5 flex items-center gap-4 overflow-hidden relative group">
									<button
										onClick={() =>
											setShowSuccessAlert(
												false,
											)
										}
										className="absolute top-2 right-2 p-1 text-zinc-400 hover:text-zinc-900 rounded-full opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
									>
										<X
											size={
												14
											}
										/>
									</button>
									<div className="h-10 w-10 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600 border border-emerald-100 shrink-0">
										<CheckCheck
											size={
												20
											}
										/>
									</div>
									<div className="flex-1 text-left">
										<p className="text-[13px] font-bold text-emerald-900 tracking-tight leading-none">
											Pengiriman
											Selesai
										</p>
										<p className="text-[11px] text-emerald-600/80 font-medium mt-2 leading-relaxed">
											Seluruh
											laporan
											telah
											berhasil
											dikirim.
										</p>
									</div>
								</div>
							</motion.div>
						)}
					</AnimatePresence>
				</div>
			</div>

			<ConfirmModal
				isOpen={
					isConfirmOpen
				}
				onClose={() =>
					setIsConfirmOpen(
						false,
					)
				}
				onConfirm={() => {
					setIsConfirmOpen(
						false,
					);
					confirmAction();
				}}
				{...confirmConfig}
			/>
		</div>
	);
};

export default AdminLayout;

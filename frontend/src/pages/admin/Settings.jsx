import React, { useState, useEffect, useCallback, useRef } from "react";
import { useOutletContext } from "react-router";
import {
	Save,
	RefreshCw,
	Power,
	ShieldCheck,
	Info,
	Loader2,
	AlertCircle,
} from "lucide-react";
import { toast } from "react-toastify";

import api from "@/api/axios";
import { cn } from "@/utils/utils";
import {
	Button,
	Card,
	CardHeader,
	CardContent,
	CardFooter,
} from "@/components/ui";

const Settings = () => {
	const { askConfirmation } = useOutletContext();

	// 1. State Declarations
	const [settings, setSettings] = useState({
		is_exam_active: true,
		is_maintenance_mode: false,
	});
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [isError, setIsError] = useState(false);
	const [isInitialized, setIsInitialized] =
		useState(false);
	const isFetching = useRef(false);

	// 2. Fetch Logic
	const fetchSettings = useCallback(
		async (
			isManual = false,
		) => {
			if (
				isFetching.current
			)
				return;
			isFetching.current = true;

			const toastId =
				"settings-fetch";
			if (
				isManual ||
				!isInitialized
			)
				setIsError(
					false,
				);
			if (
				isManual ===
				true
			)
				toast.loading(
					"Memperbarui pengaturan...",
					{
						toastId,
					},
				);
			if (
				!isInitialized
			)
				setLoading(
					true,
				);

			try {
				const res =
					await api.get(
						"/admin/settings",
					);
				setSettings(
					res.data,
				);
				if (
					isManual ===
					true
				) {
					toast.update(
						toastId,
						{
							render: "Pengaturan diperbarui.",
							type: "success",
							isLoading: false,
							autoClose: 2000,
						},
					);
				}
				setIsInitialized(
					true,
				);
			} catch (err) {
				setIsError(
					true,
				);
				const errorMsg =
					"Gagal memuat pengaturan.";
				if (
					isManual ===
					true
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
				} else if (
					isInitialized
				) {
					toast.error(
						errorMsg,
						{
							toastId,
						},
					);
				}
			} finally {
				setLoading(
					false,
				);
				isFetching.current = false;
			}
		},
		[isInitialized],
	);

	useEffect(() => {
		fetchSettings(false);
	}, [fetchSettings]);

	// 3. Action Handlers
	const handleSave = async () => {
		setSaving(true);
		const toastId =
			toast.loading(
				"Menyimpan perubahan...",
			);
		try {
			await api.post(
				"/admin/settings",
				settings,
			);
			toast.update(
				toastId,
				{
					render: "Pengaturan berhasil disimpan.",
					type: "success",
					isLoading: false,
					autoClose: 3000,
				},
			);
		} catch (err) {
			toast.update(
				toastId,
				{
					render: "Gagal menyimpan pengaturan.",
					type: "error",
					isLoading: false,
					autoClose: 3000,
				},
			);
		} finally {
			setSaving(
				false,
			);
		}
	};

	const handleToggleMaintenance = () => {
		if (loading || isError)
			return;
		const nextState =
			!settings.is_maintenance_mode;
		if (nextState) {
			askConfirmation(
				() => {
					setSettings(
						(
							prev,
						) => ({
							...prev,
							is_maintenance_mode: nextState,
						}),
					);
				},
				{
					title: "Aktifkan Mode Pemeliharaan?",
					message: (
						<>
							Website
							akan{" "}
							<strong>
								terkunci
								total
							</strong>{" "}
							untuk
							seluruh
							peserta.
							Hanya
							Admin
							yang
							tetap
							bisa
							mengakses
							Dashboard.
							Gunakan
							ini
							hanya
							untuk
							perbaikan
							mendadak
							atau
							update
							sistem.
						</>
					),
					confirmText: "Ya, Masuk Mode Maintenance",
					type: "danger",
				},
			);
		} else {
			askConfirmation(
				() => {
					setSettings(
						(
							prev,
						) => ({
							...prev,
							is_maintenance_mode: nextState,
						}),
					);
				},
				{
					title: "Matikan Mode Pemeliharaan?",
					message: "Website akan kembali normal dan dapat diakses oleh seluruh peserta.",
					confirmText: "Ya, Normalkan Kembali",
					type: "info",
				},
			);
		}
	};

	const handleToggleExam = () => {
		if (loading || isError)
			return;
		const nextState =
			!settings.is_exam_active;
		if (nextState) {
			askConfirmation(
				() => {
					setSettings(
						(
							prev,
						) => ({
							...prev,
							is_exam_active: nextState,
						}),
					);
				},
				{
					title: "Aktifkan Akses Ujian?",
					message: (
						<>
							Anda
							akan{" "}
							<strong>
								membuka
								kembali
							</strong>{" "}
							akses
							login
							dan
							pengerjaan
							ujian
							untuk
							seluruh
							peserta.
						</>
					),
					confirmText: "Ya, Aktifkan",
					type: "info",
				},
			);
		} else {
			askConfirmation(
				() => {
					setSettings(
						(
							prev,
						) => ({
							...prev,
							is_exam_active: nextState,
						}),
					);
				},
				{
					title: "Matikan Akses Ujian?",
					message: (
						<>
							Tindakan
							ini
							akan{" "}
							<strong>
								memutus
								paksa
							</strong>{" "}
							pengerjaan
							ujian
							yang
							sedang
							berlangsung.
							Seluruh
							peserta{" "}
							<strong>
								tidak
								akan
								bisa
								login
							</strong>{" "}
							atau
							memulai
							ujian
							baru
							sampai
							diaktifkan
							kembali.
						</>
					),
					confirmText: "Ya, Matikan Sekarang",
					type: "danger",
				},
			);
		}
	};

	// 4. Render States
	if (loading && !isInitialized) {
		return (
			<div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
				<div className="space-y-2">
					<div className="h-8 w-48 bg-zinc-200 rounded-md animate-pulse" />
					<div className="h-4 w-64 bg-zinc-100 rounded-md animate-pulse" />
				</div>
				<div className="grid gap-6">
					{[
						1,
						2,
					].map(
						(
							i,
						) => (
							<Card
								key={
									i
								}
								className="border-zinc-200 shadow-sm"
							>
								<CardHeader className="bg-zinc-50/50 border-b border-zinc-100 flex flex-row items-center gap-3 py-4">
									<div className="w-10 h-10 bg-zinc-200 rounded-lg animate-pulse" />
									<div className="space-y-1.5">
										<div className="h-4 w-32 bg-zinc-200 rounded animate-pulse" />
										<div className="h-3 w-48 bg-zinc-100 rounded animate-pulse" />
									</div>
								</CardHeader>
								<CardContent className="p-6">
									<div className="flex justify-between items-center gap-6">
										<div className="space-y-2 flex-1">
											<div className="h-4 w-24 bg-zinc-200 rounded animate-pulse" />
											<div className="h-3 w-full max-w-sm bg-zinc-100 rounded animate-pulse" />
											<div className="h-3 w-3/4 bg-zinc-100 rounded animate-pulse" />
										</div>
										<div className="w-12 h-7 bg-zinc-200 rounded-full animate-pulse shrink-0" />
									</div>
								</CardContent>
							</Card>
						),
					)}
				</div>
			</div>
		);
	}

	if (isError && !isInitialized) {
		return (
			<div className="h-[60vh] flex flex-col items-center justify-center gap-6 animate-in fade-in duration-500">
				<div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center border border-red-100 shadow-sm">
					<AlertCircle
						size={
							40
						}
						className="text-red-500"
					/>
				</div>
				<div className="text-center space-y-2 max-w-sm">
					<h3 className="text-xl font-bold text-zinc-900">
						Gagal
						Memuat
						Data
					</h3>
					<p className="text-zinc-500 text-sm leading-relaxed">
						Terjadi
						kesalahan
						saat
						mengambil
						konfigurasi
						sistem.
						Silakan
						periksa
						koneksi
						internet
						Anda
						dan
						coba
						lagi.
					</p>
				</div>
				<Button
					onClick={() =>
						fetchSettings(
							true,
						)
					}
					className="bg-zinc-900 text-white hover:bg-zinc-800 min-w-[140px] shadow-lg shadow-zinc-200"
				>
					<RefreshCw
						size={
							16
						}
						className="mr-2"
					/>
					Coba
					Lagi
				</Button>
			</div>
		);
	}

	return (
		<div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
			<div>
				<h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">
					Pengaturan
					Sistem
				</h1>
				<p className="text-sm text-zinc-500 mt-1 font-medium">
					Konfigurasi
					global
					aplikasi
					HECO
				</p>
			</div>

			<div className="grid gap-6">
				<Card className="border-zinc-200 overflow-hidden shadow-sm">
					<CardHeader className="bg-zinc-50/50 border-b border-zinc-100 flex flex-row items-center gap-3 py-4">
						<div className="p-2.5 bg-blue-100 text-blue-600 rounded-lg">
							<Power
								size={
									22
								}
							/>
						</div>
						<div>
							<h2 className="text-sm sm:text-base font-bold text-zinc-900 capitalize">
								Kontrol
								Akses
								Ujian
							</h2>
							<p className="text-[11px] sm:text-xs text-zinc-500 font-medium capitalize mt-0.5">
								Saklar
								Utama
								Aktivitas
								Peserta
							</p>
						</div>
					</CardHeader>
					<CardContent className="p-6">
						<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 sm:gap-8">
							<div className="flex-1 space-y-1.5">
								<p className="text-base font-bold text-zinc-900">
									Status
									Aktif
									Ujian
								</p>
								<p className="text-sm text-zinc-500 leading-relaxed max-w-md">
									Jika
									dinonaktifkan,
									seluruh
									peserta
									tidak
									akan
									bisa
									login
									atau
									memulai
									ujian.
									Admin
									tetap
									bisa
									mengakses
									dashboard.
								</p>
							</div>
							<button
								onClick={
									handleToggleExam
								}
								disabled={
									loading
								}
								className={cn(
									"relative inline-flex h-8 w-14 shrink-0 enabled:cursor-pointer items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2",
									settings.is_exam_active
										? "bg-emerald-500"
										: "bg-zinc-200",
									loading &&
										"opacity-50 cursor-wait",
								)}
							>
								<span
									className={cn(
										"pointer-events-none block h-6 w-6 rounded-full bg-white shadow-lg ring-0 transition-transform",
										settings.is_exam_active
											? "translate-x-7"
											: "translate-x-1",
									)}
								/>
							</button>
						</div>
					</CardContent>
					<CardFooter className="bg-zinc-50/30 p-4 sm:p-5 border-t border-zinc-100 flex items-start gap-3">
						<Info
							size={
								18
							}
							className="text-zinc-400 mt-0.5 shrink-0"
						/>
						<p className="text-xs sm:text-sm text-zinc-500 font-medium italic">
							Gunakan
							ini
							untuk
							menutup
							akses
							ujian
							secara
							total
							saat
							sesi
							belum
							dimulai
							atau
							terjadi
							kendala
							darurat.
						</p>
					</CardFooter>
				</Card>

				<Card className="border-zinc-200 overflow-hidden shadow-sm">
					<CardHeader className="bg-red-50/30 border-b border-red-100 flex flex-row items-center gap-3 py-4">
						<div className="p-2.5 bg-red-100 text-red-600 rounded-lg">
							<ShieldCheck
								size={
									22
								}
							/>
						</div>
						<div>
							<h2 className="text-sm sm:text-base font-bold text-zinc-900 capitalize">
								Mode
								Pemeliharaan
								(Maintenance)
							</h2>
							<p className="text-[11px] sm:text-xs text-zinc-500 font-medium capitalize mt-0.5">
								Kunci
								Sistem
								Untuk
								Perbaikan
							</p>
						</div>
					</CardHeader>
					<CardContent className="p-6">
						<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 sm:gap-8">
							<div className="flex-1 space-y-1.5">
								<p className="text-base font-bold text-zinc-900">
									Status
									Maintenance
								</p>
								<p className="text-sm text-zinc-500 leading-relaxed max-w-md">
									Aktifkan
									ini
									untuk
									memblokir
									akses
									peserta
									secara
									total.
									Admin
									tetap
									bisa
									mengelola
									data
									sementara
									sistem
									sedang
									diperbaiki.
								</p>
							</div>
							<button
								onClick={
									handleToggleMaintenance
								}
								disabled={
									loading
								}
								className={cn(
									"relative inline-flex h-8 w-14 shrink-0 enabled:cursor-pointer items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2",
									settings.is_maintenance_mode
										? "bg-red-600"
										: "bg-zinc-200",
									loading &&
										"opacity-50 cursor-wait",
								)}
							>
								<span
									className={cn(
										"pointer-events-none block h-6 w-6 rounded-full bg-white shadow-lg ring-0 transition-transform",
										settings.is_maintenance_mode
											? "translate-x-7"
											: "translate-x-1",
									)}
								/>
							</button>
						</div>
					</CardContent>
				</Card>

				<div className="flex justify-end gap-3 pt-4">
					<Button
						variant="secondary"
						onClick={() =>
							fetchSettings(
								true,
							)
						}
						disabled={
							saving
						}
						className="disabled:opacity-50 disabled:cursor-wait min-w-[100px]"
					>
						Batal
					</Button>
					<Button
						onClick={
							handleSave
						}
						disabled={
							saving
						}
						className="bg-zinc-900 enabled:hover:bg-zinc-800 text-white min-w-[120px] disabled:opacity-50 disabled:cursor-wait"
					>
						{saving ? (
							<RefreshCw
								size={
									16
								}
								className="animate-spin mr-2"
							/>
						) : (
							<Save
								size={
									16
								}
								className="mr-2"
							/>
						)}
						Simpan
						Perubahan
					</Button>
				</div>
			</div>
		</div>
	);
};

export default Settings;

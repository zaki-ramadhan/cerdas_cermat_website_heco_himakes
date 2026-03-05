import React, { useState, useEffect, useCallback, useRef } from "react";
import { useOutletContext } from "react-router";
import { Save, RefreshCw, Power, ShieldCheck, Info, AlertCircle, Clock, BellRing } from "lucide-react";
import { toast } from "react-toastify";
import api from "@/api/axios";
import { cn } from "@/utils/utils";
import { Button, Card, CardHeader, CardContent, CardFooter } from "@/components/ui";

const Settings = () => {
	const { askConfirmation } = useOutletContext();

	const [settings, setSettings] = useState({
		is_exam_active: true,
		is_maintenance_mode: false,
		maintenance_duration: "15-30 Menit",
		maintenance_countdown: 60,
	});
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [isError, setIsError] = useState(false);
	const [isInitialized, setIsInitialized] = useState(false);
	const isFetching = useRef(false);

	const fetchSettings = useCallback(async (isManual = false) => {
		if (isFetching.current) return;
		isFetching.current = true;

		const toastId = "settings-fetch";
		if (isManual || !isInitialized) setIsError(false);
		if (isManual === true) toast.loading("Memperbarui pengaturan...", { toastId });
		if (!isInitialized) setLoading(true);

		try {
			const res = await api.get("/admin/settings");
			setSettings(prev => ({
				...prev,
				...res.data,
				maintenance_duration: res.data.maintenance_duration || prev.maintenance_duration,
				maintenance_countdown: parseInt(res.data.maintenance_countdown) || prev.maintenance_countdown
			}));
			if (isManual === true) {
				toast.update(toastId, { render: "Pengaturan diperbarui.", type: "success", isLoading: false, autoClose: 2000 });
			}
			setIsInitialized(true);
		} catch (err) {
			setIsError(true);
			if (isManual === true) toast.update(toastId, { render: "Gagal memuat pengaturan.", type: "error", isLoading: false, autoClose: 3000 });
		} finally {
			setLoading(false);
			isFetching.current = false;
		}
	}, [isInitialized]);

	useEffect(() => {
		fetchSettings(false);
	}, [fetchSettings]);

	const handleSave = async () => {
		setSaving(true);
		const toastId = toast.loading("Menyimpan perubahan...");
		try {
			const payload = {
				...settings,
				duration: settings.maintenance_duration,
				countdown: settings.maintenance_countdown
			};
			await api.post("/admin/settings", payload);
			toast.update(toastId, { render: "Pengaturan berhasil disimpan.", type: "success", isLoading: false, autoClose: 3000 });
		} catch (err) {
			toast.update(toastId, { render: "Gagal menyimpan pengaturan.", type: "error", isLoading: false, autoClose: 3000 });
		} finally {
			setSaving(false);
		}
	};

	const handleToggleMaintenance = () => {
		if (loading || isError) return;
		const nextState = !settings.is_maintenance_mode;
		const title = nextState ? "Aktifkan Mode Pemeliharaan?" : "Matikan Mode Pemeliharaan?";
		const message = nextState 
			? <>Sistem akan <strong>terkunci total</strong> untuk seluruh peserta. Hanya Admin yang tetap bisa mengakses Dashboard.</>
			: "Sistem akan kembali normal dan dapat diakses oleh seluruh peserta.";
		
		askConfirmation(() => setSettings(prev => ({ ...prev, is_maintenance_mode: nextState })), {
			title, message,
			confirmText: nextState ? "Ya, Aktifkan Maintenance" : "Ya, Normalkan Kembali",
			type: nextState ? "danger" : "info",
		});
	};

	const handleToggleExam = () => {
		if (loading || isError) return;
		const nextState = !settings.is_exam_active;
		const title = nextState ? "Aktifkan Akses Ujian?" : "Matikan Akses Ujian?";
		const message = nextState 
			? "Anda akan membuka kembali akses login dan pengerjaan ujian untuk seluruh peserta."
			: <>Tindakan ini akan <strong>memutus paksa</strong> pengerjaan ujian. Peserta tidak akan bisa login atau memulai ujian baru.</>;

		askConfirmation(() => setSettings(prev => ({ ...prev, is_exam_active: nextState })), {
			title, message,
			confirmText: nextState ? "Ya, Aktifkan" : "Ya, Matikan Sekarang",
			type: nextState ? "info" : "danger",
		});
	};

	if (isError && !isInitialized) return (
		<div className="h-[60vh] flex flex-col items-center justify-center gap-6">
			<AlertCircle size={40} className="text-red-500" />
			<Button onClick={() => fetchSettings(true)} className="bg-zinc-900 text-white min-w-[140px]">
				<RefreshCw size={16} className="mr-2" /> Coba Lagi
			</Button>
		</div>
	);

	return (
		<div className="max-w-2xl mx-auto py-8 px-4 md:px-0 space-y-8 animate-in fade-in duration-500">
			<div>
				<h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">Pengaturan Sistem</h1>
				<p className="text-sm text-zinc-500 mt-1 font-medium">Konfigurasi operasional global aplikasi HECO</p>
			</div>

			<div className="grid gap-6">
				<Card className="border-zinc-200 overflow-hidden shadow-sm">
					<CardHeader className="bg-zinc-50/50 border-b border-zinc-100 flex flex-row items-center gap-3 py-4">
						<div className="p-2.5 bg-blue-100 text-blue-600 rounded-lg"><Power size={22} /></div>
						<div><h2 className="text-sm sm:text-base font-bold text-zinc-900">Kontrol Akses Ujian</h2></div>
					</CardHeader>
					<CardContent className="p-6">
						<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
							<div className="flex-1 space-y-1.5">
								<p className="text-base font-bold text-zinc-900">Status Aktif Ujian</p>
								<p className="text-sm text-zinc-500 leading-relaxed max-w-md">Menentukan apakah peserta diperbolehkan melakukan login dan pengerjaan soal saat ini.</p>
							</div>
							<button onClick={handleToggleExam} disabled={loading} className={cn("relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors cursor-pointer", settings.is_exam_active ? "bg-emerald-500" : "bg-zinc-200")}>
								<span className={cn("block h-6 w-6 rounded-full bg-white shadow-lg transition-transform", settings.is_exam_active ? "translate-x-7" : "translate-x-1")} />
							</button>
						</div>
					</CardContent>
				</Card>

				<Card className="border-zinc-200 overflow-hidden shadow-sm">
					<CardHeader className="bg-red-50/30 border-b border-red-100 flex flex-row items-center gap-3 py-4">
						<div className="p-2.5 bg-red-100 text-red-600 rounded-lg"><ShieldCheck size={22} /></div>
						<div><h2 className="text-sm sm:text-base font-bold text-zinc-900">Mode Pemeliharaan (Maintenance)</h2></div>
					</CardHeader>
					<CardContent className="p-6 space-y-8">
						<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
							<div className="flex-1 space-y-1.5">
								<p className="text-base font-bold text-zinc-900">Status Global Maintenance</p>
								<p className="text-sm text-zinc-500 leading-relaxed max-w-md">Aktifkan ini untuk memblokir seluruh aktivitas peserta sementara sistem diperbaiki.</p>
							</div>
							<button onClick={handleToggleMaintenance} disabled={loading} className={cn("relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors cursor-pointer", settings.is_maintenance_mode ? "bg-red-600" : "bg-zinc-200")}>
								<span className={cn("block h-6 w-6 rounded-full bg-white shadow-lg transition-transform", settings.is_maintenance_mode ? "translate-x-7" : "translate-x-1")} />
							</button>
						</div>

						<div className="pt-6 border-t border-red-50 grid grid-cols-1 sm:grid-cols-2 gap-8">
							<div className="space-y-3">
								<div className="flex items-center gap-2 text-zinc-400">
									<Clock size={14} />
									<label className="text-[10px] font-bold uppercase tracking-widest">Estimasi Downtime (Teks)</label>
								</div>
								<input type="text" className="w-full h-11 px-4 rounded-xl border border-zinc-200 text-sm focus:border-red-500 focus:ring-1 focus:ring-red-100 outline-none transition-all" placeholder="Contoh: 15-30 Menit" value={settings.maintenance_duration} onChange={(e) => setSettings(prev => ({ ...prev, maintenance_duration: e.target.value }))} />
								<p className="text-[11px] text-zinc-500 leading-relaxed font-medium">Informasi pasif (estimasi) yang akan ditampilkan di layar maintenance peserta dan isi email notifikasi.</p>
							</div>
							<div className="space-y-3">
								<div className="flex items-center gap-2 text-zinc-400">
									<BellRing size={14} />
									<label className="text-[10px] font-bold uppercase tracking-widest">Jeda Peringatan (Detik)</label>
								</div>
								<input type="number" className="w-full h-11 px-4 rounded-xl border border-zinc-200 text-sm focus:border-red-500 focus:ring-1 focus:ring-red-100 outline-none transition-all" placeholder="60" value={settings.maintenance_countdown} onChange={(e) => setSettings(prev => ({ ...prev, maintenance_countdown: e.target.value }))} />
								<p className="text-[11px] text-zinc-500 leading-relaxed font-medium">Hitung mundur otomatis sebelum layar peserta dikunci. Berikan waktu peserta (misal: 60s) agar tidak kaget.</p>
							</div>
						</div>
					</CardContent>
				</Card>

				<div className="flex justify-end gap-3 pt-4 pb-8">
					<Button variant="secondary" onClick={() => fetchSettings(true)} className="h-11 px-6 font-semibold">Batal</Button>
					<Button onClick={handleSave} disabled={saving} className="h-11 pl-4 pr-6 bg-zinc-950 text-white font-semibold rounded-xl active:scale-95 transition-all">
						{saving ? <RefreshCw size={18} className="animate-spin mr-2" /> : <Save size={18} className="mr-2" />}
						Simpan Perubahan
					</Button>
				</div>
			</div>
		</div>
	);
};

export default Settings;

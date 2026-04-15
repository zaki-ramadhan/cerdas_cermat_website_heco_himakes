import React from "react";
import { Settings, Shield, FileText, Power, List, Image, RefreshCw, FileDown, Send, Zap } from "lucide-react";
import {
	WorkflowStage,
	PageLink,
	UIButton,
} from "@/components/admin/GuideComponents";
import AdminNote from "@/components/admin/AdminNote";
import { cn } from "@/utils/utils";

const AdminGuide = ({ navigate }) => {
	const guideData = [
		{
			number: "1",
			title: "Tahap Persiapan",
			icon: Settings,
			color: "blue",
			steps: [
				{
					content: (
						<span>
							Buka{" "}
							<PageLink
								label="Pengaturan"
								to="/admin/settings"
								navigate={navigate}
							/>{" "}
							dan pastikan tombol{" "}
							<UIButton icon={Power}>
								Ujian Aktif
							</UIButton>{" "}
							dalam posisi menyala agar peserta bisa mulai.
						</span>
					),
				},
				{
					content: (
						<span>
							Siapkan kategori & soal ujian di menu{" "}
							<PageLink
								label="Bank Soal"
								to="/admin/questions"
								navigate={navigate}
							/>.
						</span>
					),
				},
				{
					content: (
						<span>
							Buat kode di{" "}
							<PageLink
								label="Kode Akses"
								to="/admin/access-codes"
								navigate={navigate}
							/>{" "}
							& aktifkan satu kode (ikon{" "}
							<Zap size={10} className="inline text-amber-500 fill-amber-500" />) agar otomatis terkirim ke email pendaftar baru.
						</span>
					),
				},
			],
		},
		{
			number: "2",
			title: "Pengawasan Live",
			icon: Shield,
			color: "amber",
			steps: [
				{
					content: (
						<span>
							Pantau aktivitas di{" "}
							<PageLink
								label="Pelanggaran"
								to="/admin/violations"
								navigate={navigate}
							/>. Indikator merah akan muncul otomatis jika peserta terdeteksi melakukan kecurangan.
						</span>
					),
				},
				{
					content: (
						<span>
							Gunakan toggle mode{" "}
							<UIButton icon={List}>
								Detail Log
							</UIButton>{" "}
							untuk melihat kronologi kejadian & klik tombol{" "}
							<UIButton icon={Image}>
								Lihat Bukti
							</UIButton>{" "}
							untuk memverifikasi foto.
						</span>
					),
				},
				{
					content: (
						<span>
							Jika terjadi kendala teknis pada peserta, gunakan tombol{" "}
							<UIButton icon={RefreshCw} className="bg-zinc-800 text-white border-zinc-900">
								Reset
							</UIButton>{" "}
							untuk mengulang sesi mereka.
						</span>
					),
				},
			],
		},
		{
			number: "3",
			title: "Hasil & Laporan",
			icon: FileText,
			color: "emerald",
			steps: [
				{
					content: (
						<span>
							Tinjau perolehan skor di{" "}
							<PageLink
								label="Hasil Ujian"
								to="/admin/results"
								navigate={navigate}
							/>. Data akan terupdate otomatis begitu peserta menekan tombol selesai.
						</span>
					),
				},
				{
					content: (
						<span>
							Unduh laporan lengkap melalui tombol{" "}
							<UIButton icon={FileDown} className="bg-emerald-600 text-white border-emerald-700">
								Ekspor Excel
							</UIButton>{" "}
							di pojok kanan atas halaman daftar peserta atau hasil ujian.
						</span>
					),
				},
				{
					content: (
						<span>
							Kirim hasil secara massal ke email masing-masing peserta melalui tombol{" "}
							<UIButton icon={Send} className="bg-blue-600 text-white border-blue-700">
								Kirim
							</UIButton>{" "}
							yang tersedia di barisan menu atas.
						</span>
					),
				},
			],
		},
	];

	return (
		<div className="space-y-6 pt-4">
			<div className="flex flex-col gap-1">
				<h2 className="text-xl font-semibold text-zinc-900">Alur Kerja Admin</h2>
				<p className="text-sm text-zinc-500 font-medium">Ikuti tahapan berikut untuk menjalankan manajemen ujian dengan optimal</p>
			</div>

			<div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden p-6 sm:p-8">
				<div className="relative">
					<div className="hidden md:block absolute top-6 left-[16.66%] right-[16.66%] h-0.5 bg-zinc-100 -z-0 rounded-full">
						<div className="h-full w-full bg-linear-to-r from-blue-200 via-amber-200 to-emerald-200"></div>
					</div>

					<div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8">
						{guideData.map((stage) => (
							<WorkflowStage
								key={stage.number}
								number={stage.number}
								title={stage.title}
								icon={stage.icon}
								color={stage.color}
							>
								{stage.steps.map((step, idx) => (
									<li key={idx} className="flex gap-3 items-start">
										<span className={cn("font-semibold mt-1", {
											"text-blue-500": stage.color === "blue",
											"text-amber-500": stage.color === "amber",
											"text-emerald-500": stage.color === "emerald",
										})}>
											•
										</span>
										{step.content}
									</li>
								))}
							</WorkflowStage>
						))}
					</div>
				</div>
			</div>

			<AdminNote
				title="Catatan Pemeliharaan & Keamanan"
				variant="amber"
				badge="Urgent"
			>
				Jika terjadi kendala sistem yang mendesak, Anda dapat mengaktifkan <span className="text-amber-900 font-bold italic">Mode Pemeliharaan Sistem</span> di Halaman <PageLink label="Pengaturan" to="/admin/settings" navigate={navigate} />.
				<span className="block mt-1 font-semibold text-amber-900/90 underline decoration-amber-300 underline-offset-2">
					Dampak Fatal: Seluruh sesi ujian yang sedang berjalan akan terhenti otomatis dan akses login akan ditutup total hingga mode ini dimatikan kembali.
				</span>
			</AdminNote>
		</div>
	);
};

export default AdminGuide;

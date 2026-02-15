import React from "react";
import { Settings, Shield, FileText } from "lucide-react";
import {
	WorkflowStage,
	PageLink,
	UIButton,
} from "@/components/admin/GuideComponents";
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
								navigate={
									navigate
								}
							/>{" "}
							and
							nyalakan
							opsi
							tombol{" "}
							<UIButton>
								Ujian
								Aktif
							</UIButton>
							.
						</span>
					),
				},
				{
					content: (
						<span>
							Siapkan
							kategori
							&
							soal
							ujian
							di
							menu{" "}
							<PageLink
								label="Bank Soal"
								to="/admin/questions"
								navigate={
									navigate
								}
							/>
							.
						</span>
					),
				},
				{
					content: (
						<span>
							Buat
							kode
							akses
							di{" "}
							<PageLink
								label="Kode Akses"
								to="/admin/access-codes"
								navigate={
									navigate
								}
							/>
							.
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
							Pantau
							peserta
							di{" "}
							<PageLink
								label="Pelanggaran"
								to="/admin/violations"
								navigate={
									navigate
								}
							/>{" "}
							&
							aktifkan
							tombol{" "}
							<UIButton className="bg-red-50 border-red-200 text-red-600">
								WATCH
								LIVE
							</UIButton>
							.
						</span>
					),
				},
				{
					content: (
						<span>
							Gunakan
							filter
							tombol{" "}
							<UIButton>
								Log
								Kejadian
							</UIButton>{" "}
							&
							klik
							tombol{" "}
							<UIButton>
								Lihat
								Bukti
							</UIButton>{" "}
							untuk
							cek
							foto.
						</span>
					),
				},
				{
					content: (
						<span>
							Jika
							perlu,
							gunakan
							tombol{" "}
							<UIButton className="bg-zinc-800 text-white border-zinc-900">
								Reset
							</UIButton>{" "}
							untuk
							mengulang
							sesi.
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
							Tinjau
							skor
							pada
							tabel
							ringkasan
							di
							bawah
							atau
							detail
							lengkapnya
							di{" "}
							<PageLink
								label="Hasil Ujian"
								to="/admin/results"
								navigate={
									navigate
								}
							/>
							.
						</span>
					),
				},
				{
					content: (
						<span>
							Unduh
							arsip
							data
							melalui
							tombol{" "}
							<UIButton className="bg-emerald-50 border-emerald-200 text-emerald-700">
								Ekspor
								Excel
							</UIButton>{" "}
							di
							pojok
							kanan
							atas
							halaman
							ini.
						</span>
					),
				},
				{
					content: (
						<span>
							Kirim
							hasil
							massal
							ke
							email
							peserta
							melalui
							tombol{" "}
							<UIButton className="bg-blue-600 text-white border-blue-700">
								Kirim
							</UIButton>{" "}
							di
							barisan
							menu
							atas.
						</span>
					),
				},
			],
		},
	];

	return (
		<div className="space-y-4 pt-4">
			<div className="flex flex-col gap-1">
				<h2 className="text-xl font-semibold text-zinc-900">
					Alur
					Kerja
					Admin
				</h2>
				<p className="text-sm text-zinc-500">
					Ikuti
					tahapan
					berikut
					untuk
					menjalankan
					ujian
					dengan
					lancar.
				</p>
			</div>

			<div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden p-6 sm:p-8">
				<div className="relative">
					<div className="hidden md:block absolute top-6 left-[16.66%] right-[16.66%] h-0.5 bg-zinc-100 -z-0 rounded-full">
						<div className="h-full w-full bg-linear-to-r from-blue-200 via-amber-200 to-emerald-200"></div>
					</div>

					<div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8">
						{guideData.map(
							(
								stage,
							) => (
								<WorkflowStage
									key={
										stage.number
									}
									number={
										stage.number
									}
									title={
										stage.title
									}
									icon={
										stage.icon
									}
									color={
										stage.color
									}
								>
									{stage.steps.map(
										(
											step,
											idx,
										) => (
											<li
												key={
													idx
												}
												className="flex gap-3 items-start"
											>
												<span
													className={cn(
														"font-semibold mt-1",
														{
															"text-blue-500":
																stage.color ===
																"blue",
															"text-amber-500":
																stage.color ===
																"amber",
															"text-emerald-500":
																stage.color ===
																"emerald",
														},
													)}
												>
													•
												</span>
												{
													step.content
												}
											</li>
										),
									)}
								</WorkflowStage>
							),
						)}
					</div>
				</div>
			</div>
		</div>
	);
};

export default AdminGuide;

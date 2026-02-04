import React, { useEffect, useRef } from "react";
import {
	Eye,
	Trash2,
	Edit2,
	Hash,
	Copy,
	Inbox,
	Loader2,
	AlertCircle,
	Image,
	Send,
	Zap,
	ZapOff,
	Filter,
	RefreshCw as LucideRefreshCw,
	ClipboardList,
	Trophy,
	Medal,
	Award,
} from "lucide-react";

import { Badge, Tooltip, Button as UIButton } from "@/components/ui";
import { cn, maskEmail, renderMath, sanitizeHtml } from "@/utils/utils";
import { StatusBadge } from "@/components/StatusBadge";

import MathContent from "@/components/MathContent";

const AdminTable = React.memo(
	({
		activeTab,
		user,
		loading,
		error,
		loadingText = "Data",
		violationViewMode = "logs",
		data = [],
		currentPage,
		itemsPerPage,
		isBulkMode = false,
		selectedIds = [],
		onSelect,
		onSelectAll,
		onCopy,
		onDetail,
		onEdit,
		onSend,
		onDelete,
		onToggleActive,
	}) => {
		const [
			previewMedia,
			setPreviewMedia,
		] = React.useState(null);

		const safeData =
			Array.isArray(
				data,
			)
				? data
				: [];
		const tableRef =
			useRef(
				null,
			);

		const isAllSelected =
			safeData.length >
				0 &&
			safeData.every(
				(
					item,
				) =>
					selectedIds.includes(
						item.id,
					),
			);

		useEffect(() => {
			const handleEsc =
				(
					e,
				) => {
					if (
						e.key ===
						"Escape"
					)
						setPreviewMedia(
							null,
						);
				};
			window.addEventListener(
				"keydown",
				handleEsc,
			);
			return () =>
				window.removeEventListener(
					"keydown",
					handleEsc,
				);
		}, []);

		const renderHeaders =
			() => {
				const noHeader =
					(
						<th className="px-2 py-4 w-12 text-center text-zinc-400 font-bold text-sm">
							No
						</th>
					);
				const checkHeader =
					isBulkMode ? (
						<th className="w-14 pl-4 pr-2 py-4 text-center">
							<div className="flex items-center justify-center">
								<input
									type="checkbox"
									checked={
										isAllSelected
									}
									onChange={() =>
										onSelectAll(
											safeData.map(
												(
													d,
												) =>
													d.id,
											),
											!isAllSelected,
										)
									}
									className="w-4 h-4 text-blue-600 border-zinc-300 rounded focus:ring-blue-500 cursor-pointer transition-all"
								/>
							</div>
						</th>
					) : null;

				if (
					activeTab ===
						"participants" ||
					activeTab ===
						"dashboard"
				) {
					return (
						<tr className="text-xs">
							{
								checkHeader
							}
							{
								noHeader
							}
							<th className="px-6 py-4 min-w-[200px] font-semibold text-zinc-500 text-left">
								Peserta
							</th>
							<th className="px-6 py-4 min-w-[200px] font-semibold text-zinc-500 text-left">
								Email
							</th>
							<th className="px-6 py-4 min-w-[120px] font-semibold text-zinc-500 text-center">
								Kode
								Akses
							</th>
							<th className="px-6 py-4 min-w-[150px] font-semibold text-zinc-500 text-center">
								Status
							</th>
							<th className="px-6 py-4 w-[120px] font-semibold text-center text-zinc-500">
								Pelanggaran
							</th>
							<th className="px-6 py-4 w-[120px] font-semibold text-center text-zinc-500">
								Skor
							</th>
							<th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">
								Waktu
								Selesai
							</th>
							<th className="px-6 py-4 w-[140px] text-center font-semibold text-zinc-500">
								Aksi
							</th>
						</tr>
					);
				}
				if (
					activeTab ===
					"admins"
				) {
					return (
						<tr className="text-xs">
							{
								checkHeader
							}
							{
								noHeader
							}
							<th className="px-6 py-4 min-w-[200px] font-semibold text-zinc-500 text-left">
								Administrator
							</th>
							<th className="px-6 py-4 min-w-[250px] font-semibold text-zinc-500 text-left">
								Email
							</th>
							<th className="px-6 py-4 w-[150px] font-semibold text-zinc-500 text-center">
								Peran
							</th>
							<th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">
								Dibuat
							</th>
							<th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">
								Diperbarui
							</th>
							<th className="px-6 py-4 w-[140px] text-center font-semibold text-zinc-500">
								Aksi
							</th>
						</tr>
					);
				}
				if (
					activeTab ===
					"results"
				) {
					return (
						<tr className="text-xs">
							{
								checkHeader
							}
							{
								noHeader
							}
							<th className="px-2 py-4 w-12 text-center text-zinc-400 font-semibold">
								Rank
							</th>
							<th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">
								Nama
								Peserta
							</th>
							<th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">
								Email
							</th>
							<th className="px-6 py-4 w-[100px] font-semibold text-center text-zinc-500">
								Skor
							</th>
							<th className="px-6 py-4 w-[120px] font-semibold text-center text-zinc-500">
								Benar/Total
							</th>
							<th className="px-6 py-4 w-[100px] font-semibold text-center text-zinc-500">
								Durasi
							</th>
							<th className="px-6 py-4 w-[100px] font-semibold text-center text-zinc-500">
								Pelanggaran
							</th>
							<th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">
								Waktu
								Selesai
							</th>
							<th className="px-6 py-4 w-[100px] text-center font-semibold text-zinc-500">
								Aksi
							</th>
						</tr>
					);
				}
				if (
					activeTab ===
					"questions"
				) {
					return (
						<tr className="text-xs">
							{
								checkHeader
							}
							{
								noHeader
							}
							<th className="px-4 py-4 min-w-[300px] font-semibold text-zinc-500 text-left">
								Pertanyaan
							</th>
							<th className="px-4 py-4 w-[180px] font-semibold text-zinc-500 text-center">
								Kategori
							</th>
							<th className="px-4 py-4 w-[140px] text-center font-semibold text-zinc-500">
								Aksi
							</th>
						</tr>
					);
				}
				if (
					activeTab ===
					"categories"
				) {
					return (
						<tr className="text-xs">
							{
								checkHeader
							}
							{
								noHeader
							}
							<th className="px-6 py-4 min-w-[250px] font-semibold text-zinc-500 text-left">
								Nama
								Kategori
							</th>
							<th className="px-6 py-4 w-[150px] font-semibold text-center text-zinc-500">
								Total
								Soal
							</th>
							<th className="px-6 py-4 w-[150px] font-semibold text-center text-zinc-500">
								Rata-rata
							</th>
							<th className="px-6 py-4 w-[150px] text-center font-semibold text-zinc-500">
								Aksi
							</th>
						</tr>
					);
				}
				if (
					activeTab ===
					"violations"
				) {
					if (
						violationViewMode ===
						"summary"
					) {
						return (
							<tr className="text-xs">
								{
									checkHeader
								}
								{
									noHeader
								}
								<th className="px-4 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">
									Nama
									Peserta
								</th>
								<th className="px-4 py-4 min-w-[200px] font-semibold text-zinc-500 text-left">
									Email
								</th>
								<th className="px-4 py-4 w-[150px] font-semibold text-center text-zinc-500">
									Total
									Pelanggaran
								</th>
								<th className="px-4 py-4 w-[120px] font-semibold text-center text-zinc-500">
									Status
									Sesi
								</th>
								<th className="px-4 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">
									Waktu
									Terakhir
								</th>
								<th className="px-4 py-4 w-[100px] text-center font-semibold text-zinc-500">
									Aksi
								</th>
							</tr>
						);
					}
					return (
						<tr className="text-xs">
							{
								checkHeader
							}
							{
								noHeader
							}
							<th className="px-4 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">
								Nama
								Peserta
							</th>
							<th className="px-4 py-4 min-w-[200px] font-semibold text-zinc-500 text-left">
								Email
							</th>
							<th className="px-4 py-4 w-[150px] font-semibold text-zinc-500 text-center">
								Jenis
							</th>
							<th className="px-4 py-4 w-[120px] font-semibold text-zinc-500 text-center">
								Waktu
							</th>
							<th className="px-4 py-4 w-[80px] font-semibold text-center text-zinc-500">
								Bukti
							</th>
							<th className="px-4 py-4 w-[100px] text-center font-semibold text-zinc-500">
								Aksi
							</th>
						</tr>
					);
				}
				if (
					activeTab ===
					"audit-logs"
				) {
					return (
						<tr className="text-xs">
							{
								noHeader
							}
							<th className="px-6 py-4 w-[180px] font-bold text-zinc-500 text-left">
								Waktu
							</th>
							<th className="px-6 py-4 min-w-[150px] font-bold text-zinc-500 text-left">
								Admin
							</th>
							<th className="px-6 py-4 w-[120px] font-bold text-zinc-500 text-center">
								Aksi
							</th>
							<th className="px-6 py-4 w-[150px] font-bold text-zinc-500 text-center">
								Target
							</th>
							<th className="px-6 py-4 min-w-[250px] font-bold text-zinc-500 text-left">
								Detail
							</th>
						</tr>
					);
				}
				return (
					<tr className="text-xs">
						{
							checkHeader
						}
						{
							noHeader
						}
						<th className="px-6 py-4 min-w-[180px] font-semibold text-zinc-500 text-left">
							Kode
							Akses
						</th>
						<th className="px-6 py-4 w-[120px] font-semibold text-zinc-500 text-center">
							Durasi
						</th>
						<th className="px-6 py-4 w-[180px] font-semibold text-zinc-500 text-center">
							Berakhir
							Pada
						</th>
						<th className="px-6 py-4 w-[150px] font-semibold text-zinc-500 text-center group cursor-help">
							<Tooltip
								content="Status berdasarkan masa berlaku & kuota penggunaan"
								side="top"
							>
								<span className="border-b border-dashed border-zinc-400">
									Validitas
								</span>
							</Tooltip>
						</th>
						<th className="px-6 py-4 w-[120px] font-semibold text-center text-zinc-500">
							Penggunaan
						</th>
						<th className="px-6 py-4 w-[120px] text-center font-semibold text-zinc-500">
							Aksi
						</th>
					</tr>
				);
			};

		const translateAction = (
			action,
		) => {
			const map =
				{
					CREATE: "Menambah",
					UPDATE: "Mengubah",
					DELETE: "Menghapus",
					LOGIN: "Masuk",
					LOGOUT: "Keluar",
					RESET: "Mereset",
					SEND: "Mengirim",
					EXPORT: "Ekspor",
					TOGGLE: "Ubah Status",
					EMAIL_FAILED: "Gagal Email",
					DELETE_FAILED: "Gagal Hapus",
				};
			return (
				map[
					action
				] ||
				action
			);
		};

		const translateTarget = (
			target,
		) => {
			const map =
				{
					Category: "Kategori",
					Question: "Soal",
					AccessCode: "Kode Akses",
					Participant: "Peserta",
					Admin: "Admin",
					Settings: "Pengaturan",
					ExamResults: "Hasil Ujian",
					Violation: "Pelanggaran",
				};
			return (
				map[
					target
				] ||
				target
			);
		};

		const renderRow = (
			item,
			index,
		) => {
			const rowNumber =
				(currentPage -
					1) *
					itemsPerPage +
				index +
				1;
			const isSelected =
				selectedIds.includes(
					item.id,
				);
			const uniqueKey = `${item.id}-${index}`;
			const noCell =
				(
					<td className="px-2 py-4 text-center text-sm text-zinc-400 font-bold w-12">
						{
							rowNumber
						}
					</td>
				);
			const checkCell =
				isBulkMode ? (
					<td className="w-14 pl-4 pr-2 py-4 text-center">
						<input
							type="checkbox"
							checked={
								isSelected
							}
							readOnly
							className="w-4 h-4 text-blue-600 border-zinc-300 rounded focus:ring-blue-500 cursor-pointer"
						/>
					</td>
				) : null;

			const handleRowClick =
				(
					e,
				) => {
					if (
						isBulkMode
					)
						onSelect(
							item.id,
						);
				};

			const stopProp =
				(
					e,
				) =>
					e.stopPropagation();

			if (
				activeTab ===
					"participants" ||
				activeTab ===
					"dashboard"
			) {
				return (
					<tr
						key={
							uniqueKey
						}
						onClick={
							handleRowClick
						}
						className={cn(
							"transition-colors group text-zinc-700 border-b border-zinc-50",
							isBulkMode &&
								"cursor-pointer",
							isSelected
								? "bg-blue-50/60"
								: "hover:bg-zinc-50/50",
						)}
					>
						{
							checkCell
						}
						{
							noCell
						}
						<td className="px-6 py-4">
							<div className="flex flex-col">
								<div className="flex items-center gap-2">
									<p className="font-semibold text-zinc-900 leading-tight text-sm truncate max-w-[180px]">
										{item.name ||
											item
												.user
												?.name ||
											"-"}
									</p>
									{item
										.latest_exam_attempt
										?.status ===
									"cheated" ? (
										<StatusBadge
											type="violation-indicator"
											status="cheated"
										/>
									) : (
										(item
											.latest_exam_attempt
											?.violations_count >
											0 ||
											item.violations_count >
												0) && (
											<StatusBadge
												type="violation-indicator"
												status="violation"
											/>
										)
									)}
								</div>
							</div>
						</td>
						<td className="px-6 py-4 text-xs text-zinc-500 truncate max-w-48">
							{maskEmail(
								item.email ||
									item
										.user
										?.email,
							)}
						</td>
						<td className="px-6 py-4 text-center">
							<div className="flex justify-center">
								{item
									.latest_exam_attempt
									?.access_code ? (
									<button
										onClick={(
											e,
										) => {
											stopProp(
												e,
											);
											onCopy?.(
												item
													.latest_exam_attempt
													.access_code
													.code,
												"Kode",
											);
										}}
										className="group relative flex items-center gap-2 font-mono text-[11px] text-zinc-500 bg-zinc-100 px-2 py-1 rounded border border-zinc-200 transition-all enabled:cursor-pointer"
									>
										{
											item
												.latest_exam_attempt
												.access_code
												.code
										}
										<ClipboardList
											size={
												14
											}
											className="text-zinc-500 opacity-0 group-hover:opacity-100 transition-all shrink-0"
										/>
									</button>
								) : (
									"-"
								)}
							</div>
						</td>
						<td className="px-6 py-4">
							<div className="flex justify-center">
								<StatusBadge
									type="participants"
									status={
										item
											.latest_exam_attempt
											?.status
									}
								/>
							</div>
						</td>
						<td className="px-6 py-4 text-center">
							<span
								className={cn(
									"text-xs font-semibold",
									(item
										.latest_exam_attempt
										?.violations_count ||
										item.violations_count ||
										0) >
										0
										? "text-red-600"
										: "text-zinc-400",
								)}
							>
								{item
									.latest_exam_attempt
									?.violations_count ||
									item.violations_count ||
									0}
							</span>
						</td>
						<td className="px-6 py-4 text-zinc-900 font-semibold text-xs text-center">
							{item
								.latest_exam_attempt
								?.score ||
								0}{" "}
							Poin
						</td>
						<td className="px-6 py-4 text-xs text-zinc-500 font-medium">
							{item
								.latest_exam_attempt
								?.submitted_at
								? new Date(
										item
											.latest_exam_attempt
											.submitted_at,
									).toLocaleString(
										"id-ID",
										{
											dateStyle: "medium",
											timeStyle: "short",
										},
									)
								: "-"}
						</td>
						<td
							className="px-6 py-4 text-center"
							onClick={
								stopProp
							}
						>
							<div className="flex justify-center gap-1.5">
								<button
									onClick={() =>
										onDetail?.(
											item,
										)
									}
									className="p-2 bg-white border border-zinc-200 text-zinc-500 rounded-lg transition-all enabled:hover:text-zinc-900 enabled:hover:bg-zinc-50 enabled:active:scale-95 cursor-pointer"
								>
									<Eye
										size={
											16
										}
									/>
								</button>
								{onDelete && (
									<button
										onClick={() =>
											onDelete(
												item.id,
											)
										}
										disabled={
											item
												.latest_exam_attempt
												?.status ===
											"in_progress"
										}
										title={
											item
												.latest_exam_attempt
												?.status ===
											"in_progress"
												? "Peserta sedang mengerjakan ujian"
												: "Hapus peserta"
										}
										className={cn(
											"p-2 border rounded-lg transition-all enabled:active:scale-95",
											item
												.latest_exam_attempt
												?.status ===
												"in_progress"
												? "bg-zinc-100 border-zinc-200 text-zinc-300 cursor-not-allowed"
												: "bg-red-50 border-red-100 text-red-600 enabled:hover:bg-red-100 cursor-pointer",
										)}
									>
										<Trash2
											size={
												16
											}
										/>
									</button>
								)}
							</div>
						</td>
					</tr>
				);
			}

			if (
				activeTab ===
				"admins"
			) {
				return (
					<tr
						key={
							uniqueKey
						}
						onClick={
							handleRowClick
						}
						className={cn(
							"transition-colors group text-zinc-700 border-b border-zinc-50",
							isBulkMode &&
								"cursor-pointer",
							isSelected
								? "bg-blue-50/60"
								: "hover:bg-zinc-50/50",
						)}
					>
						{
							checkCell
						}
						{
							noCell
						}
						<td className="px-6 py-4">
							<p className="font-semibold text-zinc-900 text-sm">
								{
									item.name
								}
							</p>
						</td>
						<td className="px-6 py-4 text-xs text-zinc-500 truncate max-w-56">
							{
								item.email
							}
						</td>
						<td className="px-6 py-4">
							<div className="flex justify-center">
								<StatusBadge type="admins" />
							</div>
						</td>
						<td className="px-6 py-4 text-xs text-zinc-500 font-medium whitespace-nowrap">
							{item.created_at
								? new Date(
										item.created_at,
									).toLocaleString(
										"id-ID",
										{
											dateStyle: "medium",
											timeStyle: "short",
										},
									)
								: "-"}
						</td>
						<td className="px-6 py-4 text-xs text-zinc-500 font-medium whitespace-nowrap">
							{item.updated_at
								? new Date(
										item.updated_at,
									).toLocaleString(
										"id-ID",
										{
											dateStyle: "medium",
											timeStyle: "short",
										},
									)
								: "-"}
						</td>
						<td
							className="px-6 py-4 text-center"
							onClick={
								stopProp
							}
						>
							<div className="flex justify-center gap-1.5">
								{onEdit && (
									<button
										onClick={() =>
											onEdit(
												item,
											)
										}
										className="p-2 bg-blue-50 border border-blue-100 text-blue-600 rounded-lg transition-all enabled:hover:bg-blue-100 enabled:active:scale-95 cursor-pointer"
									>
										<Edit2
											size={
												16
											}
										/>
									</button>
								)}
								{onDelete && (
									<button
										onClick={() =>
											onDelete(
												item.id,
											)
										}
										className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg transition-all enabled:hover:bg-red-100 enabled:active:scale-95 cursor-pointer"
									>
										<Trash2
											size={
												16
											}
										/>
									</button>
								)}
							</div>
						</td>
					</tr>
				);
			}

			if (
				activeTab ===
				"results"
			) {
				return (
					<tr
						key={
							uniqueKey
						}
						onClick={
							handleRowClick
						}
						className={cn(
							"hover:bg-zinc-50/50 text-zinc-700 border-b border-zinc-100 transition-colors",
							isBulkMode &&
								"cursor-pointer",
							isSelected
								? "bg-blue-50/60"
								: "hover:bg-zinc-50/50",
						)}
					>
						{
							checkCell
						}
						{
							noCell
						}
						<td className="px-2 py-4 text-center">
							<span
								className={cn(
									"inline-flex items-center justify-center gap-1 min-w-[28px] h-7 px-2 rounded-full text-xs font-black border",
									item.rank ===
										1
										? "bg-amber-100 text-amber-800 border-amber-200"
										: item.rank ===
											  2
											? "bg-zinc-100 text-zinc-700 border-zinc-200"
											: item.rank ===
												  3
												? "bg-orange-100 text-orange-800 border-orange-200"
												: "bg-white text-zinc-500 border-zinc-200",
								)}
							>
								{item.rank ===
									1 && (
									<Trophy
										size={
											12
										}
										className="text-amber-600"
									/>
								)}
								{item.rank ===
									2 && (
									<Medal
										size={
											12
										}
										className="text-zinc-600"
									/>
								)}
								{item.rank ===
									3 && (
									<Award
										size={
											12
										}
										className="text-orange-600"
									/>
								)}
								{
									item.rank
								}
							</span>
						</td>
						<td className="px-6 py-4">
							<p className="font-semibold text-zinc-900 text-sm truncate max-w-48">
								{item
									.user
									?.name ||
									"Anonim"}
							</p>
						</td>
						<td className="px-6 py-4 text-xs text-zinc-500 truncate max-w-48">
							{maskEmail(
								item
									.user
									?.email,
							)}
						</td>
						<td className="px-6 py-4 text-center text-sm font-semibold text-zinc-900">
							{
								item.score
							}
						</td>
						<td className="px-6 py-4 text-center text-xs font-semibold text-zinc-600">
							{
								item.correct_count
							}{" "}
							/{" "}
							{
								item.total_questions
							}
						</td>
						<td className="px-6 py-4 text-center text-xs font-semibold text-zinc-500">
							{
								item.duration_minutes
							}

							m
						</td>
						<td className="px-6 py-4 text-center">
							<span
								className={cn(
									"text-xs font-semibold",
									(item.violations_count ||
										0) >
										0
										? "text-red-600"
										: "text-zinc-400",
								)}
							>
								{item.violations_count ||
									0}
							</span>
						</td>
						<td className="px-6 py-4 text-xs text-zinc-500 font-medium">
							{new Date(
								item.submitted_at,
							).toLocaleString(
								"id-ID",
								{
									dateStyle: "medium",
									timeStyle: "short",
								},
							)}
						</td>
						<td
							className="px-6 py-4 text-center"
							onClick={
								stopProp
							}
						>
							<div className="flex justify-center gap-1.5">
								{onDetail && (
									<button
										onClick={() =>
											onDetail?.(
												item,
											)
										}
										className="p-2 bg-white border border-zinc-200 text-zinc-500 rounded-lg transition-all hover:bg-zinc-50 active:scale-95 cursor-pointer"
									>
										<Eye
											size={
												16
											}
										/>
									</button>
								)}
								{onDelete && (
									<button
										onClick={() =>
											onDelete(
												item.id,
											)
										}
										className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg transition-all hover:bg-red-100 active:scale-95 cursor-pointer"
									>
										<Trash2
											size={
												16
											}
										/>
									</button>
								)}
							</div>
						</td>
					</tr>
				);
			}

			if (
				activeTab ===
				"violations"
			) {
				if (
					violationViewMode ===
					"summary"
				) {
					return (
						<tr
							key={
								uniqueKey
							}
							onClick={
								handleRowClick
							}
							className={cn(
								"transition-colors group text-zinc-700 border-b border-zinc-50",
								isBulkMode &&
									"cursor-pointer",
								isSelected
									? "bg-blue-50/60"
									: "hover:bg-zinc-50/50",
							)}
						>
							{
								checkCell
							}
							{
								noCell
							}
							<td className="px-4 py-4">
								<div className="flex items-center gap-2">
									<p className="font-semibold text-zinc-900 text-sm truncate max-w-[180px]">
										{item.name ||
											item
												.user
												?.name ||
											"Unknown"}
									</p>
									{item.status ===
									"cheated" ? (
										<StatusBadge
											type="violation-indicator"
											status="cheated"
										/>
									) : (
										<StatusBadge
											type="violation-indicator"
											status="violation"
										/>
									)}
								</div>
							</td>
							<td className="px-4 py-4 text-xs text-zinc-500 truncate max-w-[200px]">
								{maskEmail(
									item.email ||
										item
											.user
											?.email,
								)}
							</td>
							<td className="px-4 py-4 text-center">
								<span
									className={cn(
										"font-semibold text-sm",
										(item.violations_count ||
											0) >=
											5
											? "text-red-600 font-bold"
											: "text-zinc-900",
									)}
								>
									{item.violations_count ||
										0}
								</span>
							</td>
							<td className="px-4 py-4 text-center">
								<div className="flex justify-center">
									<StatusBadge
										type="participants"
										status={
											item.status
										}
									/>
								</div>
							</td>
							<td className="px-4 py-4 text-xs font-medium text-zinc-500">
								{item.last_violation ||
								item.updated_at
									? new Date(
											item.last_violation ||
												item.updated_at,
										).toLocaleString(
											"id-ID",
											{
												dateStyle: "medium",
												timeStyle: "short",
											},
										)
									: "-"}
							</td>
							<td
								className="px-4 py-4 text-center"
								onClick={
									stopProp
								}
							>
								<div className="flex justify-center gap-1.5">
									{onDetail && (
										<button
											onClick={() =>
												onDetail?.(
													item,
												)
											}
											className="p-2 bg-white border border-zinc-200 text-zinc-500 rounded-lg transition-all hover:bg-zinc-50 active:scale-95 cursor-pointer"
										>
											<Eye
												size={
													16
												}
											/>
										</button>
									)}
									{onDelete && (
										<button
											onClick={() =>
												onDelete(
													item.id,
												)
											}
											className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg transition-all hover:bg-red-100 active:scale-95 cursor-pointer"
										>
											<Trash2
												size={
													16
												}
											/>
										</button>
									)}
								</div>
							</td>
						</tr>
					);
				}
				return (
					<tr
						key={
							uniqueKey
						}
						onClick={
							handleRowClick
						}
						className={cn(
							"transition-colors group text-zinc-700 border-b border-zinc-50",
							isBulkMode &&
								"cursor-pointer",
							isSelected
								? "bg-blue-50/60"
								: "hover:bg-zinc-50/50",
						)}
					>
						{
							checkCell
						}
						{
							noCell
						}
						<td className="px-4 py-4">
							<div className="flex items-center gap-2">
								<p className="font-semibold text-zinc-900 text-sm truncate max-w-[180px]">
									{item.name ||
										item
											.attempt
											?.user
											?.name ||
										"Unknown"}
								</p>
							</div>
						</td>
						<td className="px-4 py-4 text-sm text-zinc-500 truncate max-w-[200px]">
							{maskEmail(
								item.email ||
									item
										.attempt
										?.user
										?.email,
							)}
						</td>
						<td className="px-4 py-4">
							<div className="flex justify-center">
								<StatusBadge
									type="violations"
									status={
										item.event_type
									}
								/>
							</div>
						</td>
						<td className="px-4 py-4 text-xs text-zinc-500 text-center">
							{new Date(
								item.created_at,
							).toLocaleTimeString()}
						</td>
						<td className="px-4 py-4 text-center">
							{item.media_url ? (
								<button
									onClick={(
										e,
									) => {
										e.stopPropagation();
										setPreviewMedia(
											{
												url: item.media_url,
												type: item.media_type,
											},
										);
									}}
									className="flex items-center justify-center w-full group enabled:cursor-pointer"
								>
									<div className="p-1.5 bg-blue-50 enabled:hover:bg-blue-100 border border-blue-200 rounded-md transition-colors text-blue-600">
										<Image
											size={
												16
											}
										/>
									</div>
								</button>
							) : (
								<span className="text-zinc-300">
									-
								</span>
							)}
						</td>
						<td
							className="px-4 py-4 text-center"
							onClick={
								stopProp
							}
						>
							<div className="flex justify-center gap-1.5">
								{onDetail && (
									<button
										onClick={() =>
											onDetail?.(
												item,
											)
										}
										className="p-2 bg-white border border-zinc-200 text-zinc-500 rounded-lg transition-all hover:bg-zinc-50 active:scale-95 cursor-pointer"
									>
										<Eye
											size={
												16
											}
										/>
									</button>
								)}
								{onDelete && (
									<button
										onClick={() =>
											onDelete(
												item.id,
											)
										}
										className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg transition-all hover:bg-red-100 active:scale-95 cursor-pointer"
									>
										<Trash2
											size={
												16
											}
										/>
									</button>
								)}
							</div>
						</td>
					</tr>
				);
			}

			if (
				activeTab ===
				"audit-logs"
			) {
				return (
					<tr
						key={
							uniqueKey
						}
						className="hover:bg-zinc-50/50 transition-colors text-zinc-700 border-b border-zinc-100"
					>
						{
							noCell
						}
						<td className="px-6 py-4 text-xs text-zinc-500 font-medium">
							{new Date(
								item.created_at,
							).toLocaleString(
								"id-ID",
								{
									dateStyle: "medium",
									timeStyle: "short",
								},
							)}
						</td>
						<td className="px-6 py-4 font-semibold text-sm text-zinc-900">
							{item
								.user
								?.name ||
								"Unknown"}
						</td>
						<td className="px-6 py-4 text-center">
							<span
								className={cn(
									"inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize",
									item.action.includes(
										"DELETE",
									)
										? "bg-red-50 text-red-700 border-red-100"
										: item.action.includes(
													"CREATE",
											  )
											? "bg-green-50 text-green-700 border-green-100"
											: "bg-blue-50 text-blue-700 border-blue-100",
								)}
							>
								{translateAction(
									item.action,
								)}
							</span>
						</td>
						<td className="px-6 py-4 text-center">
							<span className="bg-zinc-100 text-zinc-600 px-2.5 py-0.5 rounded-full border border-zinc-200 text-[11px] font-semibold capitalize">
								{translateTarget(
									item.target,
								)}
							</span>
						</td>
						<td
							className="px-6 py-4 text-xs text-zinc-600 truncate max-w-xs"
							title={
								item.details
							}
						>
							{
								item.details
							}
						</td>
					</tr>
				);
			}

			return (
				<tr
					key={
						uniqueKey
					}
					onClick={
						handleRowClick
					}
					className={cn(
						"transition-colors group text-zinc-700 border-b border-zinc-50",
						isBulkMode &&
							"cursor-pointer",
						isSelected
							? "bg-blue-50/60"
							: "hover:bg-zinc-50/50",
					)}
				>
					{
						checkCell
					}
					{
						noCell
					}
					<td className="px-6 py-4 text-sm">
						{activeTab ===
						"access-codes" ? (
							<div className="flex items-center gap-2">
								<button
									onClick={(
										e,
									) => {
										e.stopPropagation();
										onCopy(
											item.code,
											"Kode Akses",
										);
									}}
									className="group flex items-center gap-2 font-mono text-sm font-semibold text-zinc-700 transition-colors text-left cursor-pointer"
								>
									{
										item.code
									}
									<ClipboardList
										size={
											14
										}
										className="text-zinc-500 opacity-0 group-hover:opacity-100 transition-all shrink-0"
									/>
								</button>
								{item.is_active && (
									<Badge className="bg-amber-100 text-amber-700 border-amber-200 text-[9px] px-1.5 py-0 h-4 font-semibold tracking-wide flex items-center gap-1 shrink-0">
										<Zap
											size={
												8
											}
											fill="currentColor"
										/>{" "}
										AUTO-SEND
									</Badge>
								)}
							</div>
						) : (
							<div className="flex items-center gap-3">
								<div className="text-zinc-900 text-sm max-w-[400px] line-clamp-2 font-semibold">
									{activeTab ===
									"categories" ? (
										item.name
									) : (
										<MathContent
											content={
												item.question_text
											}
										/>
									)}
								</div>
							</div>
						)}
					</td>
					{activeTab ===
						"access-codes" && (
						<td className="px-6 py-4 text-center">
							<span className="text-xs font-semibold text-zinc-600">
								{
									item.duration
								}{" "}
								Menit
							</span>
						</td>
					)}
					{activeTab ===
						"access-codes" && (
						<td className="px-6 py-4 text-center text-xs text-zinc-500 font-medium">
							{item.expires_at
								? new Date(
										item.expires_at,
									).toLocaleString(
										"id-ID",
										{
											dateStyle: "medium",
											timeStyle: "short",
										},
									)
								: "Selamanya"}
						</td>
					)}
					{activeTab !==
						"categories" && (
						<td className="px-6 py-4">
							<div className="flex justify-center">
								<StatusBadge
									type={
										activeTab
									}
									category={
										item
											.category
											?.name
									}
									usage={
										item.usage_count
									}
									limit={
										item.usage_limit
									}
									isActive={
										item.is_active ??
										true
									}
									expiresAt={
										item.expires_at
									}
								/>
							</div>
						</td>
					)}
					{activeTab !==
						"questions" && (
						<td className="px-6 py-4 text-center font-semibold text-xs text-zinc-900">
							{activeTab ===
							"categories"
								? `${item.questions_count} Soal`
								: activeTab ===
									  "access-codes"
									? `${item.usage_count}/${item.usage_limit || "∞"}`
									: `${item.points} Poin`}
						</td>
					)}
					{activeTab ===
						"categories" && (
						<td className="px-6 py-4 text-center font-semibold text-zinc-600">
							{Number(
								item.avg_score ||
									0,
							).toFixed(
								1,
							)}
						</td>
					)}
					<td
						className="px-6 py-4 text-center"
						onClick={
							stopProp
						}
					>
						<div className="flex justify-center gap-1.5">
							{activeTab ===
								"access-codes" && (
								<>
									<button
										onClick={() =>
											onToggleActive(
												item.id,
											)
										}
										className={cn(
											"p-2 border rounded-lg transition-all active:scale-95 cursor-pointer",
											item.is_active
												? "bg-amber-500 border-amber-600 text-white shadow-sm"
												: "bg-white border-zinc-200 text-zinc-400 hover:bg-zinc-50",
										)}
									>
										<Zap
											size={
												16
											}
											fill={
												item.is_active
													? "currentColor"
													: "none"
											}
										/>
									</button>
									<button
										onClick={() =>
											onSend?.(
												item,
											)
										}
										className="p-2 bg-emerald-50 border border-emerald-100 text-emerald-600 rounded-lg transition-all hover:bg-emerald-100 active:scale-95 cursor-pointer"
									>
										<Send
											size={
												16
											}
										/>
									</button>
								</>
							)}
							{activeTab !==
								"access-codes" &&
								onDetail && (
									<button
										onClick={() =>
											onDetail?.(
												item,
											)
										}
										className="p-2 bg-white border border-zinc-200 text-zinc-500 rounded-lg transition-all hover:bg-zinc-50 active:scale-95 cursor-pointer"
									>
										<Eye
											size={
												16
											}
										/>
									</button>
								)}
							{onEdit && (
								<button
									onClick={() =>
										onEdit(
											item,
										)
									}
									className="p-2 bg-blue-50 border border-blue-100 text-blue-600 rounded-lg transition-all hover:bg-blue-100 active:scale-95 cursor-pointer"
								>
									<Edit2
										size={
											16
										}
									/>
								</button>
							)}
							{onDelete && (
								<button
									onClick={() =>
										onDelete(
											item.id,
										)
									}
									className="p-2 bg-red-50 border border-red-100 text-red-600 rounded-lg transition-all hover:bg-red-100 active:scale-95 cursor-pointer"
								>
									<Trash2
										size={
											16
										}
									/>
								</button>
							)}
						</div>
					</td>
				</tr>
			);
		};

		if (
			loading &&
			safeData.length ===
				0
		) {
			return (
				<div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-24 text-center">
					<div className="flex flex-col items-center gap-4 text-blue-600 animate-pulse">
						<Loader2
							size={
								32
							}
							className="animate-spin"
						/>
						<p className="font-bold text-xs text-zinc-400 uppercase tracking-widest">
							Memuat{" "}
							{
								loadingText
							}
							...
						</p>
					</div>
				</div>
			);
		}

		if (error) {
			return (
				<div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-16 md:p-24 text-center">
					<div className="flex flex-col items-center gap-4">
						<div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-2 border border-red-100 shadow-sm">
							<AlertCircle
								size={
									32
								}
								className="text-red-500"
							/>
						</div>
						<div className="space-y-2">
							<h3 className="text-zinc-900 font-bold text-lg">
								Gagal
								Memuat
								Data
							</h3>
							<p className="text-zinc-500 text-sm max-w-xs mx-auto leading-relaxed">
								Terjadi
								kendala
								saat
								menghubungi
								server
								atau
								koneksi
								internet
								Anda
								terganggu.
							</p>
						</div>
					</div>
				</div>
			);
		}

		if (safeData.length === 0) {
			return (
				<div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-16 md:p-24 text-center">
					<div className="flex flex-col items-center gap-4">
						<div className="w-16 h-16 bg-zinc-50 rounded-full flex items-center justify-center mb-2 border border-zinc-100 shadow-sm">
							<Filter
								size={
									32
								}
								className="text-zinc-300"
							/>
						</div>
						<div className="space-y-2">
							<h3 className="text-zinc-900 font-bold text-lg">
								Data
								Tidak
								Ditemukan
							</h3>
							<p className="text-zinc-500 text-sm max-w-xs mx-auto leading-relaxed">
								Tidak
								ada
								data
								yang
								cocok
								dengan
								filter
								atau
								kata
								kunci
								pencarian
								Anda
								saat
								ini.
							</p>
						</div>
					</div>
				</div>
			);
		}

		return (
			<div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden relative">
				<div className="w-full custom-scrollbar-x">
					<table className="w-full text-left border-collapse min-w-[800px] md:min-w-full">
						<thead className="border-b border-zinc-200">
							{renderHeaders()}
						</thead>
						<tbody
							ref={
								tableRef
							}
							className={cn(
								"text-sm divide-y divide-zinc-100 transition-opacity duration-200",
								loading
									? "opacity-50 pointer-events-none"
									: "opacity-100",
							)}
						>
							{safeData.map(
								(
									item,
									idx,
								) =>
									item
										? renderRow(
												item,
												idx,
											)
										: null,
							)}
						</tbody>
					</table>
				</div>
				{/* Overlay refresh dihapus: gunakan toast/indikator lain */}
			</div>
		);
	},
);

export default AdminTable;

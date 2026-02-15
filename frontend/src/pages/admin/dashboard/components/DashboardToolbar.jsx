import React from "react";
import { RefreshCw, Video, Radio, FileDown, Send } from "lucide-react";
import { Button, Tooltip } from "@/components/ui";
import { cn } from "@/utils/utils";
import AdminPageHeader from "@/components/admin/AdminPageHeader";

const DashboardToolbar = ({
	loading,
	isAutoRefresh,
	countdown,
	toggleAutoRefresh,
	fetchData,
	handleExportCSV,
	handleSendResults,
	hasActiveTask,
}) => {
	const actionButtons = [
		{
			id: "refresh",
			content: (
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
			),
			tooltip: "Refresh Data",
			onClick: () =>
				fetchData(
					true,
				),
			disabled: loading,
			variant: "secondary",
			className: "h-10 w-10 p-0 bg-white border border-zinc-200 enabled:hover:bg-zinc-50 shadow-sm",
		},
		{
			id: "export",
			content: (
				<FileDown
					size={
						18
					}
				/>
			),
			tooltip: "Ekspor Data Peserta ke Excel",
			onClick: handleExportCSV,
			disabled: loading,
			className: "h-10 w-10 flex items-center justify-center rounded-lg bg-emerald-600 text-white border border-emerald-600 shadow-sm enabled:hover:bg-emerald-700",
		},
		{
			id: "send",
			content: (
				<Send
					size={
						18
					}
				/>
			),
			tooltip: hasActiveTask
				? "Proses pengiriman sedang berjalan..."
				: "Kirim Hasil ke Email Peserta",
			onClick: handleSendResults,
			disabled:
				hasActiveTask ||
				loading,
			className: cn(
				"h-10 w-10 flex items-center justify-center rounded-lg border shadow-sm",
				"bg-blue-600 text-white border-blue-600 enabled:hover:bg-blue-700",
			),
		},
	];

	return (
		<AdminPageHeader
			title="Panel Pemantauan"
			description="Sistem Kontrol & Manajemen HECO by Himakes"
		>
			{/* Live Update Toggle (Custom Logic) */}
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

			{/* Generic Actions */}
			{actionButtons.map(
				(
					btn,
				) => (
					<Tooltip
						key={
							btn.id
						}
						content={
							btn.tooltip
						}
						side="bottom"
						disabled={
							btn.disabled
						}
					>
						{btn.variant ===
						"secondary" ? (
							<Button
								variant="secondary"
								onClick={
									btn.onClick
								}
								disabled={
									btn.disabled
								}
								className={
									btn.className
								}
							>
								{
									btn.content
								}
							</Button>
						) : (
							<button
								onClick={
									btn.onClick
								}
								disabled={
									btn.disabled
								}
								className={cn(
									"transition-all enabled:active:scale-95 disabled:opacity-50 disabled:cursor-wait enabled:cursor-pointer",
									btn.className,
								)}
							>
								{
									btn.content
								}
							</button>
						)}
					</Tooltip>
				),
			)}
		</AdminPageHeader>
	);
};

export default DashboardToolbar;

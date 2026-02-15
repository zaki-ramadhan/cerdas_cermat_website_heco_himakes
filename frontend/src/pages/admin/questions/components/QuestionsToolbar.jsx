import React from "react";
import { Plus, RefreshCw, Radio, Video, Check } from "lucide-react";
import { Button, Tooltip } from "@/components/ui";
import { cn } from "@/utils/utils";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminToolbar from "@/components/admin/AdminToolbar";

const QuestionsToolbar = ({
	loading,
	isAutoRefresh,
	countdown,
	toggleAutoRefresh,
	fetchData,
	searchTerm,
	setSearchTerm,
	sortConfig,
	setSortConfig,
	isBulkMode,
	setIsBulkMode,
	setSelectedIds,
	setIsModalOpen,
	setEditMode,
	setFormData,
	filterStatus,
	setFilterStatus,
	categories,
}) => {
	const sortOptions = [
		{ v: "newest", l: "Data Terbaru", d: "desc" },
		{ v: "oldest", l: "Data Terlama", d: "asc" },
		{ v: "points_desc", l: "Poin Tertinggi", d: "desc" },
		{ v: "points_asc", l: "Poin Terendah", d: "asc" },
	];

	return (
		<div className="space-y-6">
			<AdminPageHeader
				title="Bank Soal"
				description="Manajemen koleksi pertanyaan ujian"
			>
				<Tooltip
					content={isAutoRefresh ? "Matikan Live Update" : "Aktifkan Live Update"}
					side="bottom"
					disabled={loading}
				>
					<button
						onClick={toggleAutoRefresh}
						disabled={loading}
						className={cn(
							"flex items-center gap-2 px-3 h-10 rounded-lg text-xs font-bold transition-all border shadow-sm enabled:active:scale-95",
							isAutoRefresh
								? "bg-red-600 text-white border-red-600"
								: "bg-white text-zinc-400 border-zinc-200 enabled:hover:text-zinc-600",
							!loading && "cursor-pointer",
						)}
					>
						{isAutoRefresh ? (
							<><Radio size={16} className="animate-pulse" /><span className="whitespace-nowrap">LIVE ({countdown}s)</span></>
						) : (
							<><Video size={16} /><span className="whitespace-nowrap">WATCH LIVE</span></>
						)}
					</button>
				</Tooltip>

				<Tooltip content="Refresh Data" side="bottom" disabled={loading}>
					<Button
						variant="secondary"
						onClick={() => fetchData("manual")}
						disabled={loading}
						className="h-10 w-10 p-0 bg-white border border-zinc-200 shadow-sm enabled:active:scale-95"
					>
						<RefreshCw size={18} className={loading ? "animate-spin" : ""} />
					</Button>
				</Tooltip>

				<Button
					onClick={() => {
						setEditMode(false);
						setFormData({
							category_id: "",
							question_text: "",
							options: Array.from({ length: 4 }).map((_, i) => ({
								option_text: "",
								is_correct: i === 0,
							})),
							points: 1,
						});
						setIsModalOpen(true);
					}}
					disabled={loading}
					className="h-10 pl-3 pr-5 bg-zinc-900 text-white rounded-lg font-semibold enabled:hover:bg-zinc-800 shadow-sm enabled:active:scale-[0.98]"
				>
					<Plus size={18} className="mr-2" /> Tambah Soal
				</Button>
			</AdminPageHeader>

			<AdminToolbar
				searchTerm={searchTerm}
				onSearchChange={setSearchTerm}
				searchPlaceholder="Cari pertanyaan..."
				isBulkMode={isBulkMode}
				onToggleBulkMode={() => { setIsBulkMode(!isBulkMode); setSelectedIds([]); }}
				sortOptions={sortOptions}
				currentSort={sortConfig.key}
				onSortChange={(key, direction) => setSortConfig({ key, direction })}
				isFilterActive={filterStatus !== "all"}
				filterLabel={filterStatus === "all" ? "Semua Kategori" : (categories.find(c => c.id === filterStatus)?.name || "Kategori")}
				filterContent={
					<div className="space-y-3">
						<div className="flex items-center justify-between pb-2 border-b border-zinc-100">
							<span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Filter Kategori</span>
							{filterStatus !== "all" && (
								<button onClick={() => setFilterStatus("all")} className="text-[10px] font-bold text-blue-600 hover:underline cursor-pointer">RESET</button>
							)}
						</div>
						<div className="max-h-60 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
							<button
								onClick={() => setFilterStatus("all")}
								className={cn(
									"w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors",
									filterStatus === "all" ? "bg-zinc-900 text-white font-semibold" : "text-zinc-600 hover:bg-zinc-50"
								)}
							>
								Semua Kategori
								{filterStatus === "all" && <Check size={14} />}
							</button>
							{categories.map((cat) => (
								<button
									key={cat.id}
									onClick={() => setFilterStatus(cat.id)}
									className={cn(
										"w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors",
										filterStatus === cat.id ? "bg-zinc-900 text-white font-semibold" : "text-zinc-600 hover:bg-zinc-50"
									)}
								>
									{cat.name}
									{filterStatus === cat.id && <Check size={14} />}
								</button>
							))}
						</div>
					</div>
				}
				loading={loading}
			/>
		</div>
	);
};

export default QuestionsToolbar;

import React from "react";
import { Plus, RefreshCw, Radio, Video, Check } from "lucide-react";
import { Button, Tooltip } from "@/components/ui";
import { cn } from "@/utils/utils";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminToolbar from "@/components/admin/AdminToolbar";

const CategoriesToolbar = ({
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
}) => {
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
			l: "Skor Terpilih",
			d: "desc",
		},
		{
			v: "count_desc",
			l: "Soal Terpanyak",
			d: "desc",
		},
		{
			v: "name_asc",
			l: "Nama A-Z",
			d: "asc",
		},
	];

	return (
		<div className="space-y-6">
			<AdminPageHeader
				title="Kategori Soal"
				description="Manajemen pengelompokan pertanyaan ujian"
			>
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
							"flex items-center gap-2 px-3 h-10 rounded-lg text-xs font-bold transition-all border shadow-sm enabled:active:scale-95 disabled:opacity-50",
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
						className="h-10 w-10 p-0 bg-white border border-zinc-200"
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
					className="h-10 pl-3 pr-5 bg-zinc-900 text-white rounded-lg font-semibold enabled:hover:bg-zinc-800 shadow-sm enabled:active:scale-[0.98]"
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
			</AdminPageHeader>

			<AdminToolbar
				searchTerm={
					searchTerm
				}
				onSearchChange={
					setSearchTerm
				}
				searchPlaceholder="Cari kategori..."
				isBulkMode={
					isBulkMode
				}
				onToggleBulkMode={() => {
					setIsBulkMode(
						!isBulkMode,
					);
					setSelectedIds(
						[],
					);
				}}
				sortOptions={
					sortOptions
				}
				currentSort={
					sortConfig.key
				}
				onSortChange={(
					key,
					direction,
				) =>
					setSortConfig(
						{
							key,
							direction,
						},
					)
				}
				loading={
					loading
				}
			/>
		</div>
	);
};

export default CategoriesToolbar;

import React from "react";
import HeaderActions from "@/components/admin/HeaderActions";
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
		{ v: "newest", l: "Data Terbaru", d: "desc" },
		{ v: "oldest", l: "Data Terlama", d: "asc" },
		{ v: "score_desc", l: "Skor Tertinggi", d: "desc" },
		{ v: "score_asc", l: "Skor Terendah", d: "asc" },
		{ v: "count_desc", l: "Soal Terbanyak", d: "desc" },
		{ v: "count_asc", l: "Soal Tersedikit", d: "asc" },
		{ v: "name_asc", l: "Nama A-Z", d: "asc" },
		{ v: "name_desc", l: "Nama Z-A", d: "desc" },
	];

	return (
		<div className="space-y-6">
			<AdminPageHeader
				title="Kategori Soal"
				description="Manajemen pengelompokan pertanyaan ujian"
			>
				<HeaderActions>
					<HeaderActions.WatchLive 
						isActive={isAutoRefresh}
						countdown={countdown}
						onClick={toggleAutoRefresh}
						loading={loading}
					/>
					<HeaderActions.Refresh 
						loading={loading}
						onClick={() => fetchData(true)}
					/>
					<HeaderActions.Add 
						label="Tambah Kategori"
						onClick={() => {
							setEditMode(false);
							setFormData({});
							setIsModalOpen(true);
						}}
						loading={loading}
					/>
				</HeaderActions>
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

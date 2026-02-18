import React from "react";
import HeaderActions from "@/components/admin/HeaderActions";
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
		{ v: "name_asc", l: "Pertanyaan A-Z", d: "asc" },
		{ v: "name_desc", l: "Pertanyaan Z-A", d: "desc" },
		{ v: "cat_az", l: "Kategori A-Z", d: "asc" },
		{ v: "cat_za", l: "Kategori Z-A", d: "desc" },
	];

	return (
		<div className="space-y-6">
			<AdminPageHeader
				title="Bank Soal"
				description="Manajemen koleksi pertanyaan ujian"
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
						onClick={() => fetchData("manual")}
					/>
					<HeaderActions.Add 
						label="Tambah Soal"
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
						loading={loading}
					/>
				</HeaderActions>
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
				// Menggunakan filterOptions standar agar UI konsisten
				filterOptions={[
					{ v: "all", l: "Semua Kategori" },
					...(Array.isArray(categories) ? categories.map(cat => ({ v: cat.id, l: cat.name })) : [])
				]}
				filterTitle="Filter Kategori"
				currentFilter={filterStatus}
				onFilterChange={(val) => setFilterStatus(val)}
				loading={loading}
			/>
		</div>
	);
};

export default QuestionsToolbar;

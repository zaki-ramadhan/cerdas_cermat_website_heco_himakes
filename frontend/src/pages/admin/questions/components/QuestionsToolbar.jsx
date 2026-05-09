import React from "react";
import { Trash2, Eraser, RotateCcw } from "lucide-react";
import HeaderActions from "@/components/admin/HeaderActions";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminToolbar, { TrashManagementDropdown } from "@/components/admin/AdminToolbar";

const QuestionsToolbar = ({
	loading,
	fetchData,
	searchTerm,
	setSearchTerm,
	sortConfig,
	setSortConfig,
	setIsModalOpen,
	setEditMode,
	setFormData,
	filterStatus,
	setFilterStatus,
	categories,
    onOpenCleanup,
    isTrashMode, setIsTrashMode, isSuperAdmin,
    hasTrashData = false,
    hasActiveData = false,
}) => {
	const sortOptions = [
		{ v: "newest", l: "Data Terbaru", d: "desc" },
		{ v: "oldest", l: "Data Terlama", d: "asc" },
		{ v: "name_asc", l: "Pertanyaan A-Z", d: "asc" },
		{ v: "name_desc", l: "Pertanyaan Z-A", d: "desc" },
		{ v: "cat_az", l: "Kategori A-Z", d: "asc" },
		{ v: "cat_za", l: "Kategori Z-A", d: "desc" },
	];

	const cleanupOptions = isTrashMode 
		? [
            { v: 'restore_all', l: 'Pulihkan Semua Pertanyaan', icon: <RotateCcw size={14} />, targetsTrash: true },
            { v: 'all_trash', l: 'Kosongkan Tempat Sampah', icon: <Trash2 size={14} />, targetsTrash: true }
          ]
		: [
            { v: 'all', l: 'Pindahkan Semua ke Sampah', icon: <Eraser size={14} />, requiresActiveData: true },
            { v: 'all_trash', l: 'Kosongkan Tempat Sampah', icon: <Trash2 size={14} />, targetsTrash: true }
        ];

	return (
		<div className="space-y-6">
			<AdminPageHeader
				title="Bank Soal"
				description="Manajemen koleksi pertanyaan ujian"
			>
				<HeaderActions>
					<HeaderActions.Refresh
						loading={loading}
						onClick={() => fetchData("manual")}
					/>
					{!isTrashMode && (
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
								});
								setIsModalOpen(true);
							}}
							loading={loading}
						/>
					)}
				</HeaderActions>
			</AdminPageHeader>

			<AdminToolbar
				searchTerm={searchTerm}
				onSearchChange={setSearchTerm}
				searchPlaceholder="Cari pertanyaan..."
				sortOptions={sortOptions}
				currentSort={sortConfig.key}
				onSortChange={(key, direction) => setSortConfig({ key, direction })}
				filterOptions={[
					{ v: "all", l: "Semua Kategori" },
					...(Array.isArray(categories) ? categories.map(cat => ({ v: cat.id, l: cat.name })) : [])
				]}
				filterTitle="Filter Kategori"
				currentFilter={filterStatus}
				onFilterChange={(val) => setFilterStatus(val)}
				loading={loading}
			>
				<TrashManagementDropdown 
                    isTrashMode={isTrashMode} 
                    setIsTrashMode={setIsTrashMode} 
                    cleanupOptions={isSuperAdmin ? cleanupOptions : []}
                    onCleanupSelect={onOpenCleanup}
                    onSearchClear={setSearchTerm}
                    hasTrashData={hasTrashData}
                    hasActiveData={hasActiveData}
                />
			</AdminToolbar>
		</div>
	);
};

export default QuestionsToolbar;

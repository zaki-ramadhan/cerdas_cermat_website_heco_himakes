import React from "react";
import { Trash2, RotateCcw } from "lucide-react";
import HeaderActions from "@/components/admin/HeaderActions";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminToolbar, { TrashManagementDropdown } from "@/components/admin/AdminToolbar";

const CategoriesToolbar = ({
	loading,
	fetchData,
	searchTerm,
	setSearchTerm,
	sortConfig,
	setSortConfig,
	setIsModalOpen,
	setEditMode,
	setFormData,
	onOpenCleanup,
    isTrashMode, setIsTrashMode, isSuperAdmin,
    hasTrashData = false,
    hasActiveData = false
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

	const cleanupOptions = isTrashMode 
        ? [
            { v: 'restore_all', l: 'Pulihkan Semua Kategori', icon: <RotateCcw size={14} />, targetsTrash: true },
            { v: 'all_trash', l: 'Kosongkan Tempat Sampah', icon: <Trash2 size={14} />, targetsTrash: true }
          ]
        : [{ v: 'all_trash', l: 'Kosongkan Tempat Sampah', icon: <Trash2 size={14} />, targetsTrash: true }];

	return (
		<div className="space-y-6">
			<AdminPageHeader
				title="Kategori Soal"
				description="Manajemen pengelompokan pertanyaan ujian"
			>
				<HeaderActions>
					<HeaderActions.Refresh 
						loading={loading}
						onClick={() => fetchData(true)}
					/>
					{!isTrashMode && (
						<HeaderActions.Add 
							label="Tambah Kategori"
							onClick={() => {
								setEditMode(false);
								setFormData({});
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
				searchPlaceholder="Cari kategori..."
				sortOptions={sortOptions}
				currentSort={sortConfig.key}
				onSortChange={(key, direction) => setSortConfig({ key, direction })}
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

export default CategoriesToolbar;

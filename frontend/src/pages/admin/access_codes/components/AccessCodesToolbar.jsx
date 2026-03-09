import React from "react";
import { Trash2 } from "lucide-react";
import HeaderActions from "@/components/admin/HeaderActions";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminToolbar, { TrashManagementDropdown } from "@/components/admin/AdminToolbar";

const AccessCodesToolbar = ({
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
    isTrashMode, setIsTrashMode, isSuperAdmin
}) => {
	const sortOptions = [
		{ v: "newest", l: "Data Terbaru", d: "desc" },
		{ v: "oldest", l: "Data Terlama", d: "asc" },
		{ v: "code_az", l: "Kode A-Z", d: "asc" },
		{ v: "code_za", l: "Kode Z-A", d: "desc" },
		{ v: "usage_desc", l: "Penggunaan Tertinggi", d: "desc" },
		{ v: "usage_asc", l: "Penggunaan Terendah", d: "asc" },
	];

	const cleanupOptions = isTrashMode 
		? [{ v: 'all_trash', l: 'Kosongkan Tempat Sampah', icon: <Trash2 size={14} /> }]
		: [
			{ v: 'expired', l: 'Bersihkan Kode Kedaluwarsa', icon: <Trash2 size={14} /> },
			{ v: 'fully_used', l: 'Bersihkan Kode Habis Kuota', icon: <Trash2 size={14} /> },
		];

	return (
		<div className="space-y-6">
			<AdminPageHeader
				title="Kode Akses"
				description="Manajemen kode masuk untuk pengerjaan ujian"
			>
				<HeaderActions>
					<HeaderActions.Refresh 
						loading={loading}
						onClick={() => fetchData(true)}
					/>
					{!isTrashMode && (
						<HeaderActions.Add 
							label="Buat Kode"
							onClick={() => {
								setEditMode(false);
								setFormData({
									code: "",
									usage_limit: 1,
									duration: 60,
									start_at: "",
									expires_at: "",
									description: ""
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
				searchPlaceholder="Cari kode akses..."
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
                />
			</AdminToolbar>
		</div>
	);
};

export default AccessCodesToolbar;

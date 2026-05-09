import React from "react";
import { Clock, Ban, Trash2, RotateCcw } from "lucide-react";
import AdminToolbar, { TrashManagementDropdown } from "@/components/admin/AdminToolbar";
import HeaderActions from "@/components/admin/HeaderActions";
import AdminPageHeader from "@/components/admin/AdminPageHeader";

const AccessCodesToolbar = ({
    filterStatus, setFilterStatus, setCurrentPage,
    sortConfig, setSortConfig,
    searchTerm, setSearchTerm, loading,
    onOpenCleanup,
    isTrashMode, setIsTrashMode, isSuperAdmin,
    setIsModalOpen, setEditMode, setFormData,
    hasTrashData = false,
    hasActiveData = false
}) => {
    const sortOptions = [
        { v: "newest", l: "Data Terbaru", d: "desc" },
        { v: "oldest", l: "Data Terlama", d: "asc" },
        { v: "code_az", l: "Kode A-Z", d: "asc" },
        { v: "code_za", l: "Kode Z-A", d: "desc" },
        { v: "usage_desc", l: "Terpakai Banyak", d: "desc" },
        { v: "usage_asc", l: "Terpakai Sedikit", d: "asc" },
        { v: "duration_desc", l: "Durasi Terlama", d: "desc" },
        { v: "duration_asc", l: "Durasi Tercepat", d: "asc" },
    ];

    const filterOptions = [
        { v: "all", l: "Semua Kode" },
        { v: "active", l: "Siap Pakai" },
        { v: "inactive", l: "Dinonaktifkan" },
        { v: "expired", l: "Sudah Berakhir" },
        { v: "full", l: "Kuota Penuh" },
    ];

    const cleanupOptions = isTrashMode 
        ? [
            { v: 'restore_all', l: 'Pulihkan Semua Kode', icon: <RotateCcw size={14} />, targetsTrash: true },
            { v: 'all_trash', l: 'Kosongkan Tempat Sampah', icon: <Trash2 size={14} />, targetsTrash: true }
          ]
        : [
            { v: 'expired', l: 'Kode Sudah Kedaluwarsa', icon: <Clock size={14} /> },
            { v: 'fully_used', l: 'Kode Sudah Habis Kuota', icon: <Ban size={14} /> },
            { v: 'all_trash', l: 'Kosongkan Tempat Sampah', icon: <Trash2 size={14} />, targetsTrash: true }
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
                        onClick={() => setCurrentPage(1)}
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
                                    is_active: true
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
                searchPlaceholder="Cari kode..."
                sortOptions={sortOptions}
                currentSort={sortConfig.key}
                onSortChange={(key, direction) => setSortConfig({ key, direction })}
                filterOptions={filterOptions}
                filterTitle="Filter Kode"
                currentFilter={filterStatus}
                onFilterChange={(val) => { setFilterStatus(val); setCurrentPage(1); }}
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

export default AccessCodesToolbar;

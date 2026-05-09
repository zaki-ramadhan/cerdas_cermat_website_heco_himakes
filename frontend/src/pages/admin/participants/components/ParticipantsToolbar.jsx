import React from "react";
import { UserX, UserMinus, Trash2, RotateCcw } from "lucide-react";
import AdminToolbar, { TrashManagementDropdown } from "@/components/admin/AdminToolbar";

const ParticipantsToolbar = ({
    searchTerm, setSearchTerm,
    filterStatus, setFilterStatus,
    sortConfig, setSortConfig,
    loading,
    setCurrentPage,
    onOpenCleanup,
    isTrashMode, setIsTrashMode, isSuperAdmin,
    hasTrashData = false,
    hasActiveData = false
}) => {
    const sortOptions = [
        { v: "newest", l: "Pendaftaran Terbaru", d: "desc" },
        { v: "oldest", l: "Pendaftaran Terlama", d: "asc" },
        { v: "name_asc", l: "Nama A-Z", d: "asc" },
        { v: "name_desc", l: "Nama Z-A", d: "desc" },
    ];

    const filterOptions = [
        { v: "all", l: "Semua Peserta" },
        { v: "verified", l: "Akun Terverifikasi" },
        { v: "unverified", l: "Akun Belum Verifikasi" },
        { v: "idle", l: "Belum Ujian" },
        { v: "in_progress", l: "Sedang Ujian" },
        { v: "submitted", l: "Selesai Ujian" },
        { v: "cheated", l: "Diskualifikasi" },
        { v: "violation", l: "Pernah Melanggar" },
    ];

    const cleanupOptions = isTrashMode 
        ? [
            { v: 'restore_all', l: 'Pulihkan Semua Peserta', icon: <RotateCcw size={14} />, targetsTrash: true },
            { v: 'all_trash', l: 'Kosongkan Tempat Sampah', icon: <Trash2 size={14} />, targetsTrash: true }
          ]
        : [
            { v: 'unverified', l: 'Akun Belum Verifikasi', icon: <UserX size={14} /> },
            { v: 'no_login', l: 'Akun Belum Pernah Login', icon: <UserMinus size={14} /> },
            { v: 'all_trash', l: 'Kosongkan Tempat Sampah', icon: <Trash2 size={14} />, targetsTrash: true }
        ];

    return (
        <AdminToolbar
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            searchPlaceholder="Cari nama atau email peserta..."
            sortOptions={sortOptions}
            currentSort={sortConfig.key}
            onSortChange={(key, direction) => setSortConfig({ key, direction })}
            filterOptions={filterOptions}
            filterTitle="Filter Status"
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
    );
};

export default ParticipantsToolbar;

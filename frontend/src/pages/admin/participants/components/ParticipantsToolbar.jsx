import React from "react";
import AdminToolbar from "@/components/admin/AdminToolbar";

const ParticipantsToolbar = ({
    searchTerm, setSearchTerm,
    filterStatus, setFilterStatus,
    sortConfig, setSortConfig,
    isBulkMode, setIsBulkMode, setSelectedIds,
    loading,
    setCurrentPage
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
        { v: "idle", l: "Belum Pernah Ujian" },
        { v: "in_progress", l: "Sedang Mengerjakan" },
        { v: "submitted", l: "Sudah Selesai" },
        { v: "cheated", l: "Diskualifikasi" },
        { v: "violation", l: "Pernah Melanggar" },
    ];

    return (
        <AdminToolbar
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            searchPlaceholder="Cari nama atau email peserta..."
            isBulkMode={isBulkMode}
            onToggleBulkMode={() => { setIsBulkMode(!isBulkMode); setSelectedIds([]); }}
            sortOptions={sortOptions}
            currentSort={sortConfig.key}
            onSortChange={(key, direction) => setSortConfig({ key, direction })}
            filterOptions={filterOptions}
            filterTitle="Filter Status"
            currentFilter={filterStatus}
            onFilterChange={(val) => { setFilterStatus(val); setCurrentPage(1); }}
            loading={loading}
        />
    );
};

export default ParticipantsToolbar;

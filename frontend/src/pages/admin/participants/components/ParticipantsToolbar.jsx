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
        { v: "score_desc", l: "Skor Tertinggi", d: "desc" },
        { v: "score_asc", l: "Skor Terendah", d: "asc" },
    ];

    const filterOptions = [
        { v: "all", l: "Semua Peserta" },
        { v: "online", l: "Online Saat Ini" },
        { v: "offline", l: "Sedang Offline" },
        { v: "verified", l: "Sudah Verifikasi" },
        { v: "unverified", l: "Belum Verifikasi" },
        { v: "violation", l: "Punya Pelanggaran" },
        { v: "idle", l: "Belum Ada Sesi" },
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
            // Filter Reusable
            filterOptions={filterOptions}
            filterTitle="Filter Status"
            currentFilter={filterStatus}
            onFilterChange={(val) => { setFilterStatus(val); setCurrentPage(1); }}
            loading={loading}
        />
    );
};

export default ParticipantsToolbar;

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
        { v: "newest", l: "Data Terbaru", d: "desc" },
        { v: "oldest", l: "Data Terlama", d: "asc" },
        { v: "name_asc", l: "Nama A-Z", d: "asc" },
        { v: "name_desc", l: "Nama Z-A", d: "desc" },
        { v: "score_desc", l: "Skor Tertinggi", d: "desc" },
        { v: "score_asc", l: "Skor Terendah", d: "asc" },
        { v: "violation_desc", l: "Pelanggaran Terbanyak", d: "desc" },
        { v: "violation_asc", l: "Pelanggaran Tersedikit", d: "asc" },
    ];

    const filterOptions = [
        { v: "all", l: "Semua Peserta" },
        { v: "idle", l: "Belum Ujian" },
        { v: "in_progress", l: "Mengerjakan" },
        { v: "verified", l: "Terverifikasi" },
        { v: "unverified", l: "Belum Verifikasi" },
        { v: "online", l: "Sedang Online" },
        { v: "offline", l: "Offline" },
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

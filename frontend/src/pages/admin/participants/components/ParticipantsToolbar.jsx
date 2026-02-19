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
        { v: "all", l: "Semua Status" },
        { v: "verified", l: "Terverifikasi" },
        { v: "unverified", l: "Belum Verifikasi" },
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

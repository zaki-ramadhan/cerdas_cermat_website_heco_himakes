import React from "react";
import AdminToolbar from "@/components/admin/AdminToolbar";

const AccessCodesToolbar = ({
    isBulkMode, setIsBulkMode, setSelectedIds,
    filterStatus, setFilterStatus, setCurrentPage,
    sortConfig, setSortConfig,
    searchTerm, setSearchTerm, loading
}) => {
    const sortOptions = [
        { v: "newest", l: "Data Terbaru", d: "desc" },
        { v: "oldest", l: "Data Terlama", d: "asc" },
        { v: "az", l: "Kode A-Z", d: "asc" },
        { v: "za", l: "Kode Z-A", d: "desc" },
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

    return (
        <AdminToolbar
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            searchPlaceholder="Cari kode..."
            isBulkMode={isBulkMode}
            onToggleBulkMode={() => { setIsBulkMode(!isBulkMode); setSelectedIds([]); }}
            sortOptions={sortOptions}
            currentSort={sortConfig.key}
            onSortChange={(key, direction) => setSortConfig({ key, direction })}
            // Filter Reusable
            filterOptions={filterOptions}
            filterTitle="Filter Kode"
            currentFilter={filterStatus}
            onFilterChange={(val) => { setFilterStatus(val); setCurrentPage(1); }}
            loading={loading}
        />
    );
};

export default AccessCodesToolbar;

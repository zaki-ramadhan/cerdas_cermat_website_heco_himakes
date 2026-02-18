import React from "react";
import AdminToolbar from "@/components/admin/AdminToolbar";

const ResultsToolbar = ({
    searchTerm, setSearchTerm,
    filterCategory, setFilterCategory,
    sortConfig, setSortConfig,
    categories = [],
    isBulkMode, setIsBulkMode, setSelectedIds,
    loading,
    setCurrentPage
}) => {
    const sortOptions = [
        { v: "newest", l: "Data Terbaru", d: "desc" },
        { v: "oldest", l: "Data Terlama", d: "asc" },
        { v: "score_desc", l: "Skor Tertinggi", d: "desc" },
        { v: "score_asc", l: "Skor Terendah", d: "asc" },
        { v: "duration_asc", l: "Durasi Tercepat", d: "asc" },
        { v: "duration_desc", l: "Durasi Terlama", d: "desc" },
        { v: "violation_desc", l: "Pelanggaran Terbanyak", d: "desc" },
        { v: "violation_asc", l: "Pelanggaran Tersedikit", d: "asc" },
        { v: "name_asc", l: "Nama A-Z", d: "asc" },
        { v: "name_desc", l: "Nama Z-A", d: "desc" },
    ];

    // Konversi kategori ke format filter standar
    const filterOptions = [
        { v: "all", l: "Semua Kategori" },
        ...categories.map(cat => ({ v: cat.id, l: cat.name }))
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
            filterTitle="Filter Kategori"
            currentFilter={filterCategory}
            onFilterChange={(val) => { setFilterCategory(val); setCurrentPage(1); }}
            loading={loading}
        />
    );
};

export default ResultsToolbar;

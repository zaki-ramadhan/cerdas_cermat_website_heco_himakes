import React from "react";
import AdminToolbar from "@/components/admin/AdminToolbar";

const ResultsToolbar = ({
    searchTerm, setSearchTerm,
    filterViolation, setFilterViolation,
    accessCodes = [], filterAccessCode, setFilterAccessCode,
    sortConfig, setSortConfig,
    isBulkMode, setIsBulkMode, setSelectedIds,
    loading,
    setCurrentPage
}) => {
    const sortOptions = [
        { v: "newest", l: "Selesai Terbaru", d: "desc" },
        { v: "oldest", l: "Selesai Terlama", d: "asc" },
        { v: "score_desc", l: "Skor Tertinggi", d: "desc" },
        { v: "score_asc", l: "Skor Terendah", d: "asc" },
        { v: "duration_asc", l: "Durasi Tercepat", d: "asc" },
        { v: "duration_desc", l: "Durasi Terlama", d: "desc" },
        { v: "violations_desc", l: "Pelanggaran Terbanyak", d: "desc" },
        { v: "violations_asc", l: "Pelanggaran Tersedikit", d: "asc" },
        { v: "name_asc", l: "Nama A-Z", d: "asc" },
        { v: "name_desc", l: "Nama Z-A", d: "desc" },
    ];

    const violationOptions = [
        { v: "all", l: "Semua Status" },
        { v: "has_violation", l: "Terindikasi Pelanggaran" },
        { v: "no_violation", l: "Tanpa Pelanggaran" },
    ];

    const sessionOptions = [
        { v: "all", l: "Semua Sesi" },
        ...accessCodes.map(c => ({
            v: String(c.id),
            l: c.start_at
                ? `${c.code} • ${new Date(c.start_at).toLocaleString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}`
                : c.code
        }))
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
            loading={loading}
            filterOptions={violationOptions}
            filterTitle="Status Pelanggaran"
            filterLabel={violationOptions.find(o => o.v === filterViolation)?.l || "Semua Status"}
            currentFilter={filterViolation}
            onFilterChange={(val) => { setFilterViolation(val); setCurrentPage(1); }}
        >
            <AdminToolbar.Filter
                options={sessionOptions}
                title="Filter Sesi"
                label={sessionOptions.find(o => o.v === String(filterAccessCode))?.l || "Semua Sesi"}
                currentValue={String(filterAccessCode || "all")}
                onValueChange={(val) => { setFilterAccessCode(val); setCurrentPage(1); }}
                isActive={String(filterAccessCode || "all") !== "all"}
            />
        </AdminToolbar>
    );
};

export default ResultsToolbar;

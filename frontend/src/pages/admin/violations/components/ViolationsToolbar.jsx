import React from "react";
import { LayoutGrid, List } from "lucide-react";
import AdminToolbar from "@/components/admin/AdminToolbar";
import { SegmentedControl } from "@/components/ui";

const ViolationsToolbar = ({
    viewMode, setViewMode,
    isBulkMode, setIsBulkMode, setSelectedIds,
    filterStatus, setFilterStatus,
    sortConfig, setSortConfig,
    searchTerm, setSearchTerm,
    loading,
    setCurrentPage
}) => {
    const viewOptions = [
        { v: "summary", l: "Ringkasan Data", icon: <LayoutGrid size={14} /> },
        { v: "logs", l: "Detail Log", icon: <List size={14} /> },
    ];

    const sortOptions = [
        { v: "newest", l: "Data Terbaru", d: "desc" },
        { v: "oldest", l: "Data Terlama", d: "asc" },
        { v: "violations_desc", l: "Pelanggaran Terbanyak", d: "desc" },
        { v: "violations_asc", l: "Pelanggaran Tersedikit", d: "asc" },
        { v: "name_asc", l: "Nama A-Z", d: "asc" },
        { v: "name_desc", l: "Nama Z-A", d: "desc" },
    ];

    const filterOptions = [
        { v: "all", l: "Semua Status" },
        { v: "in_progress", l: "Sedang Ujian" },
        { v: "finished", l: "Selesai" },
        { v: "violation", l: "Terindikasi Curang" },
    ];

    return (
        <div className="space-y-4">
            {/* View Mode Toggle (Modular & Animated) */}
            <SegmentedControl
                options={viewOptions}
                value={viewMode}
                onChange={setViewMode}
                className="mb-2"
            />

            <AdminToolbar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                searchPlaceholder="Cari nama atau email peserta..."
                isBulkMode={isBulkMode}
                onToggleBulkMode={() => { setIsBulkMode(!isBulkMode); setSelectedIds([]); }}
                sortOptions={sortOptions}
                currentSort={sortConfig.key}
                onSortChange={(key, direction) => setSortConfig({ key, direction })}
                // Menggunakan filterOptions standar agar UI konsisten
                filterOptions={filterOptions}
                filterTitle="Filter Status"
                currentFilter={filterStatus}
                onFilterChange={(val) => { setFilterStatus(val); setCurrentPage(1); }}
                loading={loading}
            />
        </div>
    );
};

export default ViolationsToolbar;

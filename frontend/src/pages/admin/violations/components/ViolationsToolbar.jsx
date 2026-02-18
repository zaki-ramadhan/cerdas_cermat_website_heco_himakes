import React from "react";
import { Check, LayoutGrid, List } from "lucide-react";
import { cn } from "@/utils/utils";
import AdminToolbar from "@/components/admin/AdminToolbar";

const ViolationsToolbar = ({
    viewMode, setViewMode,
    isBulkMode, setIsBulkMode, setSelectedIds,
    filterStatus, setFilterStatus,
    sortConfig, setSortConfig,
    searchTerm, setSearchTerm,
    loading,
    setCurrentPage
}) => {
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
            {/* View Mode Toggle (Unique to Violations) */}
            <div className="flex bg-zinc-100 p-1 rounded-xl w-fit mb-2">
                <button
                    onClick={() => setViewMode("summary")}
                    className={cn(
                        "flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer",
                        viewMode === "summary" ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-700"
                    )}
                >
                    <LayoutGrid size={14} /> Ringkasan
                </button>
                <button
                    onClick={() => setViewMode("logs")}
                    className={cn(
                        "flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer",
                        viewMode === "logs" ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-700"
                    )}
                >
                    <List size={14} /> Log Detail
                </button>
            </div>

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

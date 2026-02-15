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
        { v: "name_asc", l: "Nama A-Z", d: "asc" },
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
                isFilterActive={filterStatus !== "all"}
                filterLabel={filterOptions.find(o => o.v === filterStatus)?.l || "Semua Status"}
                filterContent={
                    <div className="space-y-3">
                        <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
                            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Filter Status</span>
                            {filterStatus !== "all" && (
                                <button onClick={() => { setFilterStatus("all"); setCurrentPage(1); }} className="text-[10px] font-bold text-blue-600 hover:underline cursor-pointer">RESET</button>
                            )}
                        </div>
                        <div className="max-h-60 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                            {filterOptions.map((opt) => (
                                <button
                                    key={opt.v}
                                    onClick={() => { setFilterStatus(opt.v); setCurrentPage(1); }}
                                    className={cn(
                                        "w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors",
                                        filterStatus === opt.v ? "bg-zinc-900 text-white font-semibold" : "text-zinc-600 hover:bg-zinc-50"
                                    )}
                                >
                                    {opt.l}
                                    {filterStatus === opt.v && <Check size={14} />}
                                </button>
                            ))}
                        </div>
                    </div>
                }
                loading={loading}
            />
        </div>
    );
};

export default ViolationsToolbar;

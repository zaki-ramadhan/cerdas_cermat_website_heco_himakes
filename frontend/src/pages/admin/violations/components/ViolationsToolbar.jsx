import React from "react";
import { LayoutGrid, List, RotateCcw, ShieldAlert, Trash2 } from "lucide-react";
import AdminToolbar from "@/components/admin/AdminToolbar";
import { TrashManagementDropdown } from "@/components/admin/AdminToolbar";
import { SegmentedControl } from "@/components/ui";

const ViolationsToolbar = ({
    viewMode, setViewMode,
    isBulkMode, setIsBulkMode, setSelectedIds,
    filterStatus, setFilterStatus,
    accessCodes = [], filterAccessCode, setFilterAccessCode,
    sortConfig, setSortConfig,
    searchTerm, setSearchTerm,
    loading,
    setCurrentPage,
    isDataEmpty,
    onOpenCleanup,
    isTrashMode,
    setIsTrashMode,
    isSuperAdmin,
    hasTrashData = false,
    hasActiveData = false,
}) => {
    const viewOptions = [
        { v: "summary", l: "Ringkasan", icon: <LayoutGrid size={14} /> },
        { v: "logs", l: "Detail Log", icon: <List size={14} /> },
    ];

    const sortOptions = viewMode === "logs"
        ? [
            { v: "newest", l: "Data Terbaru", d: "desc" },
            { v: "oldest", l: "Data Terlama", d: "asc" },
            { v: "name_asc", l: "Nama A-Z", d: "asc" },
            { v: "name_desc", l: "Nama Z-A", d: "desc" },
        ]
        : [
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

    const sessionOptions = [
        { v: "all", l: "Semua Sesi" },
        ...accessCodes.map(c => ({
            v: String(c.id),
            l: c.start_at
                ? `${c.code} • ${new Date(c.start_at).toLocaleString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}`
                : c.code
        }))
    ];

    const cleanupOptions = isTrashMode
        ? [
            { v: "restore_all", l: "Pulihkan Semua Data Pelanggaran", icon: <RotateCcw size={14} />, targetsTrash: true },
            { v: "all_trash", l: "Kosongkan Tempat Sampah", icon: <Trash2 size={14} />, targetsTrash: true },
        ]
        : [
            { v: "finished", l: "Pindahkan Pelanggaran Selesai", icon: <ShieldAlert size={14} />, requiresActiveData: true },
            { v: "cheated", l: "Pindahkan Diskualifikasi", icon: <ShieldAlert size={14} />, requiresActiveData: true },
            { v: "all", l: "Pindahkan Semua Data Pelanggaran", icon: <Trash2 size={14} />, requiresActiveData: true },
            { v: "all_trash", l: "Kosongkan Tempat Sampah", icon: <Trash2 size={14} />, targetsTrash: true },
        ];

    return (
        <div className="space-y-3">
            <SegmentedControl
                options={viewOptions}
                value={viewMode}
                onChange={setViewMode}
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
                filterGroups={[
                    {
                        key: "status",
                        title: "Status Sesi",
                        options: filterOptions,
                        currentValue: filterStatus,
                        onValueChange: (val) => { setFilterStatus(val); setCurrentPage(1); },
                    },
                    {
                        key: "session",
                        title: "Sesi Ujian",
                        options: sessionOptions,
                        currentValue: String(filterAccessCode || "all"),
                        onValueChange: (val) => { setFilterAccessCode(val); setCurrentPage(1); },
                    },
                ]}
                loading={loading}
                hideBulkMode={isDataEmpty}
            >
                <TrashManagementDropdown
                    isTrashMode={isTrashMode}
                    setIsTrashMode={setIsTrashMode}
                    cleanupOptions={isSuperAdmin ? cleanupOptions : []}
                    onCleanupSelect={onOpenCleanup}
                    onSearchClear={setSearchTerm}
                    hasTrashData={hasTrashData}
                    hasActiveData={hasActiveData}
                />
            </AdminToolbar>
        </div>
    );
};

export default ViolationsToolbar;

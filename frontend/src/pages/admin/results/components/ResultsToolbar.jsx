import React from "react";
import { RotateCcw, ShieldAlert, TimerOff, Trash2, Trophy } from "lucide-react";
import AdminToolbar, { TrashManagementDropdown } from "@/components/admin/AdminToolbar";

const ResultsToolbar = ({
    searchTerm,
    setSearchTerm,
    filterStatus,
    setFilterStatus,
    filterViolation,
    setFilterViolation,
    accessCodes = [],
    filterAccessCode,
    setFilterAccessCode,
    sortConfig,
    setSortConfig,
    loading,
    setCurrentPage,
    onOpenCleanup,
    isTrashMode,
    setIsTrashMode,
    isSuperAdmin,
    hasTrashData = false,
    hasActiveData = false,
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

    const statusOptions = [
        { v: "all", l: "Semua Status Ujian" },
        { v: "submitted", l: "Selesai Tepat Waktu" },
        { v: "forced_submitted", l: "Selesai Otomatis" },
        { v: "cheated", l: "Diskualifikasi" },
    ];

    const violationOptions = [
        { v: "all", l: "Semua Status Pelanggaran" },
        { v: "has_violation", l: "Terindikasi Pelanggaran" },
        { v: "no_violation", l: "Tanpa Pelanggaran" },
    ];

    const sessionOptions = [
        { v: "all", l: "Semua Sesi" },
        ...accessCodes.map((c) => ({
            v: String(c.id),
            l: c.start_at
                ? `${c.code} • ${new Date(c.start_at).toLocaleString("id-ID", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}`
                : c.code,
        })),
    ];

    const cleanupOptions = isTrashMode
        ? [
            { v: "restore_all", l: "Pulihkan Semua Hasil", icon: <RotateCcw size={14} />, targetsTrash: true },
            { v: "all_trash", l: "Kosongkan Tempat Sampah", icon: <Trash2 size={14} />, targetsTrash: true },
        ]
        : [
            { v: "submitted", l: "Pindahkan Hasil Tepat Waktu", icon: <Trophy size={14} />, requiresActiveData: true },
            { v: "forced_submitted", l: "Pindahkan Hasil Otomatis", icon: <TimerOff size={14} />, requiresActiveData: true },
            { v: "cheated", l: "Pindahkan Diskualifikasi", icon: <ShieldAlert size={14} />, requiresActiveData: true },
            { v: "all", l: "Pindahkan Semua Hasil", icon: <Trash2 size={14} />, requiresActiveData: true },
            { v: "all_trash", l: "Kosongkan Tempat Sampah", icon: <Trash2 size={14} />, targetsTrash: true },
        ];

    return (
        <AdminToolbar
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            searchPlaceholder="Cari nama atau email peserta..."
            sortOptions={sortOptions}
            currentSort={sortConfig.key}
            onSortChange={(key, direction) => setSortConfig({ key, direction })}
            loading={loading}
            filterOptions={statusOptions}
            filterTitle="Status Ujian"
            filterLabel={statusOptions.find((o) => o.v === filterStatus)?.l || "Semua Status Ujian"}
            currentFilter={filterStatus}
            onFilterChange={(val) => {
                setFilterStatus(val);
                setCurrentPage(1);
            }}
        >
            <AdminToolbar.Filter
                options={violationOptions}
                title="Status Pelanggaran"
                label={violationOptions.find((o) => o.v === filterViolation)?.l || "Semua Status Pelanggaran"}
                currentValue={filterViolation}
                onValueChange={(val) => {
                    setFilterViolation(val);
                    setCurrentPage(1);
                }}
                isActive={filterViolation !== "all"}
            />

            <AdminToolbar.Filter
                options={sessionOptions}
                title="Filter Sesi"
                label={sessionOptions.find((o) => o.v === String(filterAccessCode))?.l || "Semua Sesi"}
                currentValue={String(filterAccessCode || "all")}
                onValueChange={(val) => {
                    setFilterAccessCode(val);
                    setCurrentPage(1);
                }}
                isActive={String(filterAccessCode || "all") !== "all"}
            />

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
    );
};

export default ResultsToolbar;

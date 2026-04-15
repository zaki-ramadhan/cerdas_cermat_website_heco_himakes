import React from "react";
import AdminToolbar from "@/components/admin/AdminToolbar";

const AuditLogsToolbar = ({
    searchTerm, setSearchTerm,
    filterAction, setFilterAction,
    filterTarget, setFilterTarget,
    sortConfig, setSortConfig,
    loading
}) => {
    const sortOptions = [
        { v: "created_at", l: "Data Terbaru", d: "desc" },
        { v: "created_at_asc", l: "Data Terlama", d: "asc" },
        { v: "name_asc", l: "Admin A-Z", d: "asc" },
        { v: "name_desc", l: "Admin Z-A", d: "desc" },
    ];

    const actionOptions = [
        { v: "all", l: "Semua Aksi" },
        { v: "CREATED", l: "Menambah Data" },
        { v: "UPDATED", l: "Mengubah Data" },
        { v: "DELETED", l: "Menghapus Data" },
        { v: "RESTORED", l: "Memulihkan Data" },
        { v: "FORCE_DELETED", l: "Hapus Permanen" },
        { v: "LOGIN", l: "Login" },
        { v: "LOGOUT", l: "Logout" },
    ];

    const targetOptions = [
        { v: "all", l: "Semua Target" },
        { v: "Participant", l: "Peserta" },
        { v: "User", l: "Pengguna (Admin/Peserta)" },
        { v: "Question", l: "Soal" },
        { v: "Category", l: "Kategori" },
        { v: "AccessCode", l: "Kode Akses" },
        { v: "Setting", l: "Pengaturan" },
    ];

    return (
        <AdminToolbar
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            searchPlaceholder="Cari deskripsi atau admin..."
            sortOptions={sortOptions}
            currentSort={sortConfig.key}
            onSortChange={(key, direction) => setSortConfig({ key, direction })}
            loading={loading}
        >
            <div className="flex gap-2">
                <AdminToolbar.Filter
                    options={actionOptions}
                    currentValue={filterAction}
                    onValueChange={setFilterAction}
                    placeholder="Filter Aksi"
                />
                <AdminToolbar.Filter
                    options={targetOptions}
                    currentValue={filterTarget}
                    onValueChange={setFilterTarget}
                    placeholder="Filter Target"
                />
            </div>
        </AdminToolbar>
    );
};

export default AuditLogsToolbar;

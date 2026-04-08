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
        { v: "Menambah", l: "Menambah Data" },
        { v: "Mengubah", l: "Mengubah Data" },
        { v: "Menghapus", l: "Menghapus Data" },
        { v: "Masuk", l: "Login" },
        { v: "Keluar", l: "Logout" },
    ];

    const targetOptions = [
        { v: "all", l: "Semua Target" },
        { v: "Pengguna/Peserta", l: "Peserta" },
        { v: "Soal", l: "Soal" },
        { v: "Kategori", l: "Kategori" },
        { v: "Kode Akses", l: "Kode Akses" },
        { v: "Admin", l: "Admin" },
        { v: "Pengaturan", l: "Pengaturan" },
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

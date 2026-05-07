import React from "react";
import AdminToolbar from "@/components/admin/AdminToolbar";

const AuditLogsToolbar = ({
    searchTerm, setSearchTerm,
    filterAction, setFilterAction,
    filterTarget, setFilterTarget,
    filterRole, setFilterRole,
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
        { v: "SEND", l: "Kirim Email/Data" },
        { v: "EXPORT", l: "Ekspor Data" },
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

    const roleOptions = [
        { v: "all", l: "Semua Role" },
        { v: "super_admin", l: "Super Admin" },
        { v: "admin", l: "Admin" },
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
                <AdminToolbar.Filter
                    options={roleOptions}
                    currentValue={filterRole}
                    onValueChange={setFilterRole}
                    placeholder="Filter Role"
                />
            </div>
        </AdminToolbar>
    );
};

export default AuditLogsToolbar;

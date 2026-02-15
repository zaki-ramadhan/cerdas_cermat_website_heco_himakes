import React from "react";
import AdminToolbar from "@/components/admin/AdminToolbar";

const AuditLogsToolbar = ({
    searchTerm, setSearchTerm,
    filterAction, setFilterAction,
    sortConfig, setSortConfig,
    loading
}) => {
    const sortOptions = [
        { v: "created_at", l: "Data Terbaru", d: "desc" },
        { v: "created_at_asc", l: "Data Terlama", d: "asc" },
    ];

    const actionOptions = [
        { v: "all", l: "Semua Aksi" },
        { v: "create", l: "Tambah Data" },
        { v: "update", l: "Ubah Data" },
        { v: "delete", l: "Hapus Data" },
        { v: "login", l: "Login" },
        { v: "logout", l: "Logout" },
    ];

    return (
        <AdminToolbar
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            searchPlaceholder="Cari deskripsi atau admin..."
            sortOptions={sortOptions}
            currentSort={sortConfig.key}
            onSortChange={(key, direction) => setSortConfig({ key, direction })}
            // Filter Reusable
            filterOptions={actionOptions}
            filterTitle="Filter Aksi"
            currentFilter={filterAction}
            onFilterChange={setFilterAction}
            loading={loading}
        />
    );
};

export default AuditLogsToolbar;

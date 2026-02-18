import React from "react";
import AdminToolbar from "@/components/admin/AdminToolbar";

const AdminsToolbar = ({
    searchTerm, setSearchTerm,
    sortConfig, setSortConfig,
    isBulkMode, setIsBulkMode, setSelectedIds,
    loading
}) => {
    const sortOptions = [
        { v: "created_at", l: "Data Terbaru", d: "desc" },
        { v: "created_at_asc", l: "Data Terlama", d: "asc" },
        { v: "name_asc", l: "Nama A-Z", d: "asc" },
        { v: "name_desc", l: "Nama Z-A", d: "desc" },
        { v: "updated_at", l: "Pembaruan Terbaru", d: "desc" },
        { v: "updated_at_asc", l: "Pembaruan Terlama", d: "asc" },
    ];

    return (
        <AdminToolbar
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            searchPlaceholder="Cari admin..."
            isBulkMode={isBulkMode}
            onToggleBulkMode={() => { setIsBulkMode(!isBulkMode); setSelectedIds([]); }}
            sortOptions={sortOptions}
            currentSort={sortConfig.key}
            onSortChange={(key, direction) => setSortConfig({ key, direction })}
            loading={loading}
        />
    );
};

export default AdminsToolbar;

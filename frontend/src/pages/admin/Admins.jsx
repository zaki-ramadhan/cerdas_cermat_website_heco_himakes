import React, { useState } from "react";
import { useOutletContext } from "react-router";
import { AnimatePresence } from "framer-motion";

import AdminTable from "@/components/admin/AdminTable";
import Pagination from "@/components/admin/Pagination";
import AdminForms from "@/components/admin/AdminForms";

// Modular Components
import AdminsHeader from "./admins/components/AdminsHeader";
import AdminsToolbar from "./admins/components/AdminsToolbar";
import AdminsBulkActions from "./admins/components/AdminsBulkActions";

// Modular Hooks
import { useAdminsData } from "./admins/hooks/useAdminsData";
import { useAdminsActions } from "./admins/hooks/useAdminsActions";
import { useAdminsSelection } from "./admins/hooks/useAdminsSelection";

const Admins = () => {
    const { user, askConfirmation } = useOutletContext();
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formMode, setFormMode] = useState("add");
    const [editingItem, setEditingItem] = useState(null);

    // 1. Data Hook
    const {
        paginatedData, processedData, totalPages,
        loading, isError, fetchData,
        searchTerm, setSearchTerm, debouncedSearch, sortConfig, setSortConfig,
        currentPage, setCurrentPage, itemsPerPage, setItemsPerPage,
        isSortLoading, setIsSortLoading, setPendingIndicator,
        isInitialized
    } = useAdminsData();

    // 2. Selection Hook
    const {
        selectedIds, setSelectedIds, isBulkMode, setIsBulkMode,
        handleSelectAll, toggleSelection
    } = useAdminsSelection(debouncedSearch);

    // 3. Actions Hook
    const { handleDelete, handleBulkAction } = useAdminsActions(fetchData, askConfirmation);

    const handleAdd = () => {
        setFormMode("add");
        setEditingItem(null);
        setIsFormOpen(true);
    };

    const handleEdit = (item) => {
        setFormMode("edit");
        setEditingItem(item);
        setIsFormOpen(true);
    };

    return (
        <div className="flex flex-col gap-6 p-4 md:p-6 min-h-[calc(100vh-80px)]">
            <AdminsHeader loading={loading} onAdd={handleAdd} onRefresh={() => fetchData(true)} />

            <AdminsToolbar 
                searchTerm={searchTerm} setSearchTerm={setSearchTerm}
                sortConfig={sortConfig} setSortConfig={setSortConfig}
                isBulkMode={isBulkMode} setIsBulkMode={setIsBulkMode} setSelectedIds={setSelectedIds}
                isSortLoading={isSortLoading} setIsSortLoading={setIsSortLoading}
                setPendingIndicator={setPendingIndicator}
                loading={loading}
                setCurrentPage={setCurrentPage}
            />

            <AnimatePresence>
                {isBulkMode && selectedIds.length > 0 && (
                    <AdminsBulkActions 
                        selectedIds={selectedIds}
                        onClearSelection={() => setSelectedIds([])}
                        onBulkAction={() => handleBulkAction(selectedIds, setSelectedIds, setIsBulkMode)}
                    />
                )}
            </AnimatePresence>

            {isError ? (
                <div className="bg-white rounded-2xl border border-zinc-200 p-24 text-center">Gagal memuat data.</div>
            ) : (
                <>
                    <AdminTable 
                        activeTab="admins"
                        data={paginatedData}
                        loading={loading}
                        isInitialized={isInitialized}
                        currentPage={currentPage}
                        itemsPerPage={itemsPerPage}
                        isBulkMode={isBulkMode}
                        selectedIds={selectedIds}
                        onSelect={toggleSelection}
                        onSelectAll={handleSelectAll}
                        onEdit={handleEdit}
                        onDelete={(id) => handleDelete(id, paginatedData)}
                    />
                    {!loading && processedData.length > 0 && (
                        <div className="border-t border-zinc-100">
                            <Pagination 
                                currentPage={currentPage}
                                totalItems={processedData.length}
                                itemsPerPage={itemsPerPage}
                                onPageChange={setCurrentPage}
                                onItemsPerPageChange={setItemsPerPage}
                            />
                        </div>
                    )}
                </>
            )}

            <AdminForms 
                isOpen={isFormOpen}
                onClose={() => setIsFormOpen(false)}
                type="admins"
                mode={formMode}
                data={editingItem}
                onSuccess={() => {
                    setIsFormOpen(false);
                    fetchData();
                }}
            />
        </div>
    );
};

export default Admins;
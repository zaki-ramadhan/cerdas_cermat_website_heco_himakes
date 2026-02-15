import React, { useState } from "react";
import { useOutletContext } from "react-router";
import { AnimatePresence } from "framer-motion";

import Pagination from "@/components/admin/Pagination";
import AdminForms from "@/components/admin/AdminForms";

// Modular Components
import AccessCodesHeader from "./access-codes/components/AccessCodesHeader";
import AccessCodesToolbar from "./access-codes/components/AccessCodesToolbar";
import AccessCodesBulkActions from "./access-codes/components/AccessCodesBulkActions";
import AccessCodesInfo from "./access-codes/components/AccessCodesInfo";
import AccessCodesWarning from "./access-codes/components/AccessCodesWarning";
import AccessCodesEmptyState from "./access-codes/components/AccessCodesEmptyState";
import AdminTable from "@/components/admin/AdminTable";

// Modular Hooks
import { useAccessCodesData } from "./access-codes/hooks/useAccessCodesData";
import { useAccessCodesActions } from "./access-codes/hooks/useAccessCodesActions";
import { useAccessCodesSelection } from "./access-codes/hooks/useAccessCodesSelection";

const AccessCodes = () => {
    const { user, askConfirmation } = useOutletContext();
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formMode, setFormMode] = useState("add");
    const [editingItem, setEditingItem] = useState(null);

    // 1. Data Management Hook
    const {
        data, processedData, paginatedData, loading, isError, fetchData,
        searchTerm, setSearchTerm, debouncedSearch,
        filterStatus, setFilterStatus, isFilterLoading, setIsFilterLoading,
        sortConfig, setSortConfig, isSortLoading, setIsSortLoading,
        currentPage, setCurrentPage, itemsPerPage, setItemsPerPage,
        isInitialized
    } = useAccessCodesData();

    // 2. Selection Hook
    const {
        selectedIds, setSelectedIds, isBulkMode, setIsBulkMode,
        handleSelectAll, toggleSelection
    } = useAccessCodesSelection(debouncedSearch, filterStatus);

    // 3. Actions Hook
    const {
        handleDelete, handleBulkAction, handleToggleActive, handleSendCode, handleCopyCode
    } = useAccessCodesActions(fetchData, askConfirmation);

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
            <AccessCodesHeader loading={loading} onAdd={handleAdd} onRefresh={() => fetchData(true)} />
            
            <AccessCodesInfo />

            <AccessCodesToolbar 
                searchTerm={searchTerm} setSearchTerm={setSearchTerm}
                filterStatus={filterStatus} setFilterStatus={setFilterStatus}
                isFilterLoading={isFilterLoading} setIsFilterLoading={setIsFilterLoading}
                sortConfig={sortConfig} setSortConfig={setSortConfig}
                isBulkMode={isBulkMode} setIsBulkMode={setIsBulkMode} setSelectedIds={setSelectedIds}
                isSortLoading={isSortLoading} setIsSortLoading={setIsSortLoading}
                setCurrentPage={setCurrentPage}
                loading={loading}
            />

            <AccessCodesWarning 
                data={data} 
                loading={loading} 
                isInitialized={isInitialized} 
                debouncedSearch={debouncedSearch} 
            />

            <AnimatePresence>
                {isBulkMode && selectedIds.length > 0 && (
                    <AccessCodesBulkActions 
                        selectedIds={selectedIds}
                        onClearSelection={() => setSelectedIds([])}
                        onBulkAction={() => handleBulkAction(selectedIds, setSelectedIds, setIsBulkMode)}
                    />
                )}
            </AnimatePresence>

            {isError ? (
                <div className="bg-white rounded-2xl border border-zinc-200 p-24 text-center">Gagal memuat data.</div>
            ) : processedData.length === 0 && !loading ? (
                <AccessCodesEmptyState 
                    loading={loading}
                    isInitialized={isInitialized}
                    debouncedSearch={debouncedSearch}
                    filterStatus={filterStatus}
                    dataLength={processedData.length}
                    onAdd={handleAdd}
                />
            ) : (
                <>
                    <AdminTable 
                        activeTab="access-codes"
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
                        onDelete={(id) => handleDelete(id, data)}
                        onToggleActive={handleToggleActive}
                        onSend={handleSendCode}
                        onCopy={handleCopyCode}
                    />
                    {!loading && processedData.length > 0 && (
                        <div className="border-t border-zinc-100">
                            <Pagination 
                                currentPage={currentPage}
                                totalItems={processedData.length}
                                totalPages={Math.ceil(processedData.length / itemsPerPage)}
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
                type="access-codes"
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

export default AccessCodes;

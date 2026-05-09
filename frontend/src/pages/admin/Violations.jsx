import React from "react";
import { useOutletContext } from "react-router";
import { AnimatePresence } from "framer-motion";

import Pagination from "@/components/admin/Pagination";
import TrashCleanupModal from "@/components/admin/TrashCleanupModal";

import ViolationsHeader from "./violations/components/ViolationsHeader";
import ViolationsToolbar from "./violations/components/ViolationsToolbar";
import ViolationsBulkActions from "./violations/components/ViolationsBulkActions";
import ViolationsTableWrapper from "./violations/components/ViolationsTableWrapper";

import { useViolationsData } from "./violations/hooks/useViolationsData";
import { useViolationsActions } from "./violations/hooks/useViolationsActions";
import { useViolationsSelection } from "./violations/hooks/useViolationsSelection";
import { useAdminTrash } from "@/hooks/useAdminTrash";

const Violations = () => {
    const { user, askConfirmation, handleCopy } = useOutletContext();

    const dataHook = useViolationsData(user);
    const {
        data, setData, totalServerItems, loading, isFetching, isError, fetchData,
        searchTerm, setSearchTerm, debouncedSearch, filterStatus, setFilterStatus,
        accessCodes, filterAccessCode, setFilterAccessCode,
        sortConfig, setSortConfig,
        currentPage, setCurrentPage, itemsPerPage, setItemsPerPage,
        viewMode, setViewMode, isInitialized, isTrashMode, setIsTrashMode, trashItemsCount
    } = dataHook;

    const {
        selectedIds, setSelectedIds, isBulkMode, setIsBulkMode,
        handleSelectAll, toggleSelection
    } = useViolationsSelection(viewMode, debouncedSearch, filterStatus, filterAccessCode, isTrashMode);

    const { handleDelete, handleBulkDelete, handleExportViolations, handleRestore } = useViolationsActions(fetchData, askConfirmation, setData);
    const trash = useAdminTrash("/admin/proctoring", fetchData);

    return (
        <div className="flex flex-col gap-2 p-4 md:p-6 min-h-[calc(100vh-80px)] select-none">
            <div className="mb-2">
                <ViolationsHeader
                    loading={loading}
                    onRefresh={() => fetchData(true)}
                    onExport={() => handleExportViolations({
                        search: debouncedSearch,
                        accessCodeId: filterAccessCode,
                        status: filterStatus,
                        sortKey: sortConfig.key,
                        sortDir: sortConfig.direction,
                        viewMode,
                    })}
                    hasData={!isTrashMode && totalServerItems > 0}
                />
            </div>

            <ViolationsToolbar
                viewMode={viewMode} setViewMode={setViewMode}
                isBulkMode={isBulkMode} setIsBulkMode={setIsBulkMode} setSelectedIds={setSelectedIds}
                filterStatus={filterStatus} setFilterStatus={setFilterStatus}
                accessCodes={accessCodes} filterAccessCode={filterAccessCode} setFilterAccessCode={setFilterAccessCode}
                sortConfig={sortConfig} setSortConfig={setSortConfig}
                searchTerm={searchTerm} setSearchTerm={setSearchTerm}
                loading={loading}
                setCurrentPage={setCurrentPage}
                isDataEmpty={data.length === 0}
                onOpenCleanup={trash.handleCleanupOpen}
                isTrashMode={isTrashMode}
                setIsTrashMode={setIsTrashMode}
                isSuperAdmin={user?.role === "super_admin"}
                hasTrashData={trashItemsCount > 0}
                hasActiveData={totalServerItems > 0}
            />

            <AnimatePresence>
                {isBulkMode && selectedIds.length > 0 && (
                    <ViolationsBulkActions
                        selectedIds={selectedIds}
                        viewMode={viewMode}
                        onClearSelection={() => setSelectedIds([])}
                        onBulkAction={() => handleBulkDelete(selectedIds, data, setSelectedIds, setIsBulkMode, viewMode, isTrashMode)}
                    />
                )}
            </AnimatePresence>

            <div className="mt-1">
                <ViolationsTableWrapper
                    user={user}
                    loading={loading}
                    isFetching={isFetching}
                    isInitialized={isInitialized}
                    error={isError}
                    viewMode={viewMode}
                    data={data}
                    currentPage={currentPage}
                    itemsPerPage={itemsPerPage}
                    isBulkMode={isBulkMode}
                    selectedIds={selectedIds}
                    toggleSelection={toggleSelection}
                    handleSelectAll={handleSelectAll}
                    onCopy={handleCopy}
                    handleDelete={(id) => handleDelete(id, data, viewMode, isTrashMode)}
                    handleRestore={(id) => handleRestore(id, data)}
                    isTrashMode={isTrashMode}
                />
            </div>

            {!isError && totalServerItems > 0 && (
                <div className="border-t border-zinc-100 mt-2">
                    <Pagination
                        currentPage={currentPage}
                        totalItems={totalServerItems}
                        totalPages={Math.ceil(totalServerItems / itemsPerPage)}
                        itemsPerPage={itemsPerPage}
                        onPageChange={setCurrentPage}
                        onItemsPerPageChange={setItemsPerPage}
                    />
                </div>
            )}
            <TrashCleanupModal trash={trash} targetName="data pelanggaran" />
        </div>
    );
};

export default Violations;

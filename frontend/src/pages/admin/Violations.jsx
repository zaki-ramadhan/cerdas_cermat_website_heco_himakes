import React from "react";
import { useOutletContext } from "react-router";
import { AnimatePresence } from "framer-motion";

import { useAutoRefresh } from "@/hooks/useAutoRefresh";
import Pagination from "@/components/admin/Pagination";

// Modular Components
import ViolationsHeader from "./violations/components/ViolationsHeader";
import ViolationsToolbar from "./violations/components/ViolationsToolbar";
import ViolationsBulkActions from "./violations/components/ViolationsBulkActions";
import ViolationsTableWrapper from "./violations/components/ViolationsTableWrapper";

// Modular Hooks
import { useViolationsData } from "./violations/hooks/useViolationsData";
import { useViolationsActions } from "./violations/hooks/useViolationsActions";
import { useViolationsSelection } from "./violations/hooks/useViolationsSelection";

const Violations = () => {
    const { user, askConfirmation } = useOutletContext();

    // 1. Data Management Hook
    const {
        data, setData, totalServerItems, loading, isError, fetchData,
        searchTerm, setSearchTerm, debouncedSearch, filterStatus, setFilterStatus,
        sortConfig, setSortConfig,
        currentPage, setCurrentPage, itemsPerPage, setItemsPerPage,
        viewMode, setViewMode, isInitialized
    } = useViolationsData(user);

    // 2. Selection Hook
    const {
        selectedIds, setSelectedIds, isBulkMode, setIsBulkMode,
        handleSelectAll, toggleSelection
    } = useViolationsSelection(viewMode, debouncedSearch, filterStatus);

    // 3. Auto Refresh Hook
    const { toggleAutoRefresh, countdown, isAutoRefresh } = useAutoRefresh(() => fetchData(false, true));

    // 4. Actions Hook
    const { handleDelete, handleBulkAction, handleExportViolations } = useViolationsActions(fetchData, askConfirmation, setData);

    return (
        <div className="flex flex-col gap-6 p-4 md:p-6 min-h-[calc(100vh-80px)]">
            {/* Header Section */}
            <ViolationsHeader 
                loading={loading}
                isAutoRefresh={isAutoRefresh}
                toggleAutoRefresh={toggleAutoRefresh}
                countdown={countdown}
                onRefresh={() => fetchData(true)}
                onExport={handleExportViolations}
            />

            {/* Toolbar Section */}
            <ViolationsToolbar 
                viewMode={viewMode} setViewMode={setViewMode}
                isBulkMode={isBulkMode} setIsBulkMode={setIsBulkMode} setSelectedIds={setSelectedIds}
                filterStatus={filterStatus} setFilterStatus={setFilterStatus} 
                sortConfig={sortConfig} setSortConfig={setSortConfig} 
                searchTerm={searchTerm} setSearchTerm={setSearchTerm}
                loading={loading}
                setCurrentPage={setCurrentPage}
            />

            {/* Bulk Actions Bar */}
            <AnimatePresence>
                {isBulkMode && selectedIds.length > 0 && (
                    <ViolationsBulkActions 
                        selectedIds={selectedIds}
                        viewMode={viewMode}
                        onClearSelection={() => setSelectedIds([])}
                        onBulkAction={() => handleBulkAction(selectedIds, viewMode, setSelectedIds, setIsBulkMode)}
                    />
                )}
            </AnimatePresence>

            {/* Table Section */}
            <ViolationsTableWrapper 
                user={user}
                loading={loading}
                isInitialized={isInitialized}
                isError={isError}
                viewMode={viewMode}
                data={data}
                currentPage={currentPage}
                itemsPerPage={itemsPerPage}
                isBulkMode={isBulkMode}
                selectedIds={selectedIds}
                toggleSelection={toggleSelection}
                handleSelectAll={handleSelectAll}
                handleDelete={(id) => handleDelete(id, data, viewMode)}
            />

            {/* Pagination Footer */}
            {!loading && !isError && data.length > 0 && (
                <div className="border-t border-zinc-100">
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
        </div>
    );
};

export default Violations;

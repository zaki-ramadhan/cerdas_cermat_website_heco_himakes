import React, { useState } from "react";
import { useOutletContext } from "react-router";
import { AnimatePresence } from "framer-motion";

import AdminTable from "@/components/admin/AdminTable";
import Pagination from "@/components/admin/Pagination";
import DetailModal from "@/components/admin/DetailModal";
import StateDisplay from "@/components/admin/StateDisplay";
import TrashCleanupModal from "@/components/admin/TrashCleanupModal";

import ResultsHeader from "./results/components/ResultsHeader";
import ResultsToolbar from "./results/components/ResultsToolbar";
import ResultsBulkActions from "./results/components/ResultsBulkActions";

import { useResultsData } from "./results/hooks/useResultsData";
import { useResultsActions } from "./results/hooks/useResultsActions";
import { useResultsSelection } from "./results/hooks/useResultsSelection";
import { useAdminTrash } from "@/hooks/useAdminTrash";

const Results = () => {
    const { user, askConfirmation, handleCopy } = useOutletContext();
    const [selectedItem, setSelectedItem] = useState(null);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

    const dataHook = useResultsData();
    const {
        data, totalServerItems, loading, isFetching, isError, fetchData,
        searchTerm, setSearchTerm, debouncedSearch, filterStatus, setFilterStatus,
        filterViolation, setFilterViolation,
        accessCodes, filterAccessCode, setFilterAccessCode,
        sortConfig, setSortConfig, currentPage, setCurrentPage,
        itemsPerPage, setItemsPerPage, categories, isSortLoading,
        setIsSortLoading, isFilterLoading, setIsFilterLoading,
        isInitialized, isTrashMode, setIsTrashMode, trashItemsCount
    } = dataHook;

    const {
        selectedIds, setSelectedIds, isBulkMode, setIsBulkMode,
        handleSelectAll, toggleSelection
    } = useResultsSelection(debouncedSearch, filterStatus, filterViolation, sortConfig, filterAccessCode, isTrashMode);

    const { handleDelete, handleBulkDelete, handleExport: handleExportResults, handleSend, handleRestore } = useResultsActions(fetchData, askConfirmation, dataHook.checkQueueStatus, user);
    const trash = useAdminTrash("/admin/exam-results", fetchData);

    const handleDetail = (item) => {
        setSelectedItem(item);
        setIsDetailModalOpen(true);
    };

    return (
        <div className="flex flex-col gap-2 p-4 md:p-6 min-h-[calc(100vh-80px)] select-none">
            <div className="mb-2">
                <ResultsHeader
                    loading={loading}
                    onRefresh={() => fetchData(true)}
                    onExport={() => handleExportResults({
                        search: debouncedSearch || "",
                        status: filterStatus || "all",
                        accessCodeId: filterAccessCode || "all",
                        violationStatus: filterViolation || "all",
                        sortKey: sortConfig.key,
                        sortDir: sortConfig.direction,
                        simulation: false,
                    })} 
                    onSendResults={handleSend}
                    hasActiveTask={dataHook.hasActiveTask}
                    hasData={!isTrashMode && totalServerItems > 0}
                />
            </div>

            <ResultsToolbar
                searchTerm={searchTerm} setSearchTerm={setSearchTerm}
                filterStatus={filterStatus} setFilterStatus={setFilterStatus}
                filterViolation={filterViolation} setFilterViolation={setFilterViolation}
                accessCodes={accessCodes} filterAccessCode={filterAccessCode} setFilterAccessCode={setFilterAccessCode}
                sortConfig={sortConfig} setSortConfig={setSortConfig}
                loading={loading}
                isSortLoading={isSortLoading} setIsSortLoading={setIsSortLoading}
                isFilterLoading={isFilterLoading} setIsFilterLoading={setIsFilterLoading}
                setCurrentPage={setCurrentPage}
                onOpenCleanup={trash.handleCleanupOpen}
                isTrashMode={isTrashMode}
                setIsTrashMode={setIsTrashMode}
                isSuperAdmin={user?.role === "super_admin"}
                hasTrashData={trashItemsCount > 0}
                hasActiveData={totalServerItems > 0}
            />

            <AnimatePresence>
                {isBulkMode && selectedIds.length > 0 && (
                    <ResultsBulkActions
                        selectedIds={selectedIds}
                        onClearSelection={() => setSelectedIds([])}
                        onBulkDelete={() => handleBulkDelete(selectedIds, data, setSelectedIds, setIsBulkMode, isTrashMode)}
                    />
                )}
            </AnimatePresence>

            {isError ? (
                <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden mt-2">
                    <StateDisplay
                        type="error"
                        title="Gagal Memuat Hasil Ujian"
                        description="Terjadi kendala saat mengambil data nilai dari server. Silakan segarkan halaman atau hubungi pengembang."
                        size="md"
                    />
                </div>
            ) : (
                <div className="mt-1 flex flex-col gap-2">
                    <AdminTable
                        activeTab="results"
                        data={data}
                        loading={loading}
                        isFetching={isFetching}
                        isInitialized={isInitialized}
                        currentPage={currentPage}
                        itemsPerPage={itemsPerPage}
                        isTrashMode={isTrashMode}
                        isBulkMode={isBulkMode}
                        selectedIds={selectedIds}
                        onSelect={toggleSelection}
                        onSelectAll={handleSelectAll}
                        onDetail={handleDetail}
                        onCopy={handleCopy}
                        onDelete={(id) => handleDelete(id, data, isTrashMode)}
                        onRestore={(id) => handleRestore(id, data)}
                    />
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
                </div>
            )}

            <DetailModal
                isOpen={isDetailModalOpen}
                onClose={() => setIsDetailModalOpen(false)}
                selectedItem={selectedItem}
                activeTab="results"
                user={user}
                loading={loading}
            />
            <TrashCleanupModal trash={trash} targetName="hasil ujian" />
        </div>
    );
};

export default Results;

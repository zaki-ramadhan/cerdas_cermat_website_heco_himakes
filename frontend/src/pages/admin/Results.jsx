import React, { useState } from "react";
import { useOutletContext } from "react-router";
import { AnimatePresence } from "framer-motion";

import AdminTable from "@/components/admin/AdminTable";
import Pagination from "@/components/admin/Pagination";
import DetailModal from "@/components/admin/DetailModal";

// Modular Components
import ResultsHeader from "./results/components/ResultsHeader";
import ResultsToolbar from "./results/components/ResultsToolbar";
import ResultsBulkActions from "./results/components/ResultsBulkActions";

// Modular Hooks
import { useResultsData } from "./results/hooks/useResultsData";
import { useResultsActions } from "./results/hooks/useResultsActions";
import { useResultsSelection } from "./results/hooks/useResultsSelection";

const Results = () => {
    const { user, askConfirmation } = useOutletContext();
    const [selectedItem, setSelectedItem] = useState(null);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

    // 1. Data Hook
    const {
        data, totalServerItems, loading, isError, fetchData,
        searchTerm, setSearchTerm, debouncedSearch, filterStatus, setFilterStatus,
        sortConfig, setSortConfig, currentPage, setCurrentPage,
        itemsPerPage, setItemsPerPage, categories, isSortLoading,
        setIsSortLoading, isFilterLoading, setIsFilterLoading,
        isInitialized
    } = useResultsData();

    // 2. Selection Hook
    const {
        selectedIds, setSelectedIds, isBulkMode, setIsBulkMode,
        handleSelectAll, toggleSelection
    } = useResultsSelection(debouncedSearch, filterStatus, sortConfig);

    // 3. Actions Hook
    const { handleDelete, handleBulkAction, handleExportResults } = useResultsActions(fetchData, askConfirmation);

    const handleDetail = (item) => {
        setSelectedItem(item);
        setIsDetailModalOpen(true);
    };

    return (
        <div className="flex flex-col gap-6 p-4 md:p-6 min-h-[calc(100vh-80px)]">
            <ResultsHeader 
                loading={loading}
                onRefresh={() => fetchData(true)}
                onExport={handleExportResults}
            />

            <ResultsToolbar 
                searchTerm={searchTerm} setSearchTerm={setSearchTerm}
                filterCategory={filterStatus} setFilterCategory={setFilterStatus}
                sortConfig={sortConfig} setSortConfig={setSortConfig}
                categories={categories}
                isBulkMode={isBulkMode} setIsBulkMode={setIsBulkMode} setSelectedIds={setSelectedIds}
                loading={loading}
                isSortLoading={isSortLoading} setIsSortLoading={setIsSortLoading}
                isFilterLoading={isFilterLoading} setIsFilterLoading={setIsFilterLoading}
                setCurrentPage={setCurrentPage}
            />

            <AnimatePresence>
                {isBulkMode && selectedIds.length > 0 && (
                    <ResultsBulkActions 
                        selectedIds={selectedIds}
                        onClearSelection={() => setSelectedIds([])}
                        onBulkDelete={() => handleBulkAction(selectedIds, setSelectedIds, setIsBulkMode)}
                    />
                )}
            </AnimatePresence>

            {isError ? (
                <div className="bg-white rounded-2xl border border-zinc-200 p-24 text-center">Gagal memuat data.</div>
            ) : (
                <>
                    <AdminTable 
                        activeTab="results"
                        data={data}
                        loading={loading}
                        isInitialized={isInitialized}
                        currentPage={currentPage}
                        itemsPerPage={itemsPerPage}
                        isBulkMode={isBulkMode}
                        selectedIds={selectedIds}
                        onSelect={toggleSelection}
                        onSelectAll={handleSelectAll}
                        onDetail={handleDetail}
                        onDelete={(id) => handleDelete(id, data)}
                    />
                    {!loading && data.length > 0 && (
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
                </>
            )}

            <DetailModal 
                isOpen={isDetailModalOpen}
                onClose={() => setIsDetailModalOpen(false)}
                selectedItem={selectedItem}
                activeTab="results"
            />
        </div>
    );
};

export default Results;

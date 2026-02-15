import React, { useState } from "react";
import { useOutletContext } from "react-router";
import { AnimatePresence } from "framer-motion";

import AdminTable from "@/components/admin/AdminTable";
import Pagination from "@/components/admin/Pagination";
import DetailModal from "@/components/admin/DetailModal";

// Modular Components
import ParticipantsHeader from "./participants/components/ParticipantsHeader";
import ParticipantsToolbar from "./participants/components/ParticipantsToolbar";
import ParticipantsBulkActions from "./participants/components/ParticipantsBulkActions";

// Modular Hooks
import { useParticipantsData } from "./participants/hooks/useParticipantsData";
import { useParticipantsActions } from "./participants/hooks/useParticipantsActions";
import { useParticipantsSelection } from "./participants/hooks/useParticipantsSelection";

const Participants = () => {
    const { user, askConfirmation } = useOutletContext();
    const [selectedItem, setSelectedItem] = useState(null);
    const [isDetailOpen, setIsDetailOpen] = useState(false);

    // 1. Data Hook
    const {
        data, totalServerItems, loading, isError, fetchData,
        searchTerm, setSearchTerm, debouncedSearch, filterStatus, setFilterStatus,
        sortConfig, setSortConfig, currentPage, setCurrentPage,
        itemsPerPage, setItemsPerPage, isSortLoading, setIsSortLoading,
        isFilterLoading, setIsFilterLoading,
        isInitialized
    } = useParticipantsData(user);

    // 2. Selection Hook
    const {
        selectedIds, setSelectedIds, isBulkMode, setIsBulkMode,
        handleSelectAll, toggleSelection
    } = useParticipantsSelection(debouncedSearch, filterStatus, sortConfig);

    // 3. Actions Hook
    const { handleDelete, handleBulkAction, handleExportParticipants, isBulkDeleteProcessing } = useParticipantsActions(fetchData, askConfirmation);

    const handleDetail = (item) => {
        setSelectedItem(item);
        setIsDetailOpen(true);
    };

    return (
        <div className="flex flex-col gap-6 p-4 md:p-6 min-h-[calc(100vh-80px)]">
            <ParticipantsHeader 
                loading={loading}
                onRefresh={() => fetchData(true)}
                onExport={handleExportParticipants}
            />

            <ParticipantsToolbar 
                searchTerm={searchTerm} setSearchTerm={setSearchTerm}
                filterStatus={filterStatus} setFilterStatus={setFilterStatus}
                sortConfig={sortConfig} setSortConfig={setSortConfig}
                isBulkMode={isBulkMode} setIsBulkMode={setIsBulkMode} setSelectedIds={setSelectedIds}
                loading={loading}
                isSortLoading={isSortLoading} setIsSortLoading={setIsSortLoading}
                isFilterLoading={isFilterLoading} setIsFilterLoading={setIsFilterLoading}
                setCurrentPage={setCurrentPage}
            />

            <AnimatePresence>
                {isBulkMode && selectedIds.length > 0 && (
                    <ParticipantsBulkActions 
                        selectedIds={selectedIds}
                        onClearSelection={() => setSelectedIds([])}
                        onBulkAction={(type) => handleBulkAction(type, selectedIds, data, setSelectedIds, setIsBulkMode)}
                        isProcessing={isBulkDeleteProcessing}
                    />
                )}
            </AnimatePresence>

            {isError ? (
                <div className="bg-white rounded-2xl border border-zinc-200 p-24 text-center">Gagal memuat data.</div>
            ) : (
                <>
                    <AdminTable 
                        activeTab="participants"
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
                isOpen={isDetailOpen}
                onClose={() => setIsDetailOpen(false)}
                selectedItem={selectedItem}
                activeTab="participants"
            />
        </div>
    );
};

export default Participants;

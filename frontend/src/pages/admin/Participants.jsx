import React, { useState } from "react";
import { useOutletContext } from "react-router";
import { AnimatePresence } from "framer-motion";

import AdminTable from "@/components/admin/AdminTable";
import Pagination from "@/components/admin/Pagination";
import DetailModal from "@/components/admin/DetailModal";
import StateDisplay from "@/components/admin/StateDisplay";

import ParticipantsHeader from "./participants/components/ParticipantsHeader";
import ParticipantsToolbar from "./participants/components/ParticipantsToolbar";
import ParticipantsBulkActions from "./participants/components/ParticipantsBulkActions";

import { useParticipantsData } from "./participants/hooks/useParticipantsData";
import { useParticipantsActions } from "./participants/hooks/useParticipantsActions";
import { useParticipantsSelection } from "./participants/hooks/useParticipantsSelection";

const Participants = () => {
    const { user, askConfirmation, handleCopy } = useOutletContext();
    const [selectedItem, setSelectedItem] = useState(null);
    const [isDetailOpen, setIsDetailOpen] = useState(false);

    const dataHook = useParticipantsData(user);
    const {
        data, totalServerItems, loading, isFetching, isError, fetchData,
        searchTerm, setSearchTerm, debouncedSearch, filterStatus, setFilterStatus,
        sortConfig, setSortConfig, currentPage, setCurrentPage,
        itemsPerPage, setItemsPerPage, isSortLoading, setIsSortLoading,
        isFilterLoading, setIsFilterLoading,
        isInitialized
    } = dataHook;

    const {
        selectedIds, setSelectedIds, isBulkMode, setIsBulkMode,
        handleSelectAll, toggleSelection
    } = useParticipantsSelection(debouncedSearch, filterStatus, sortConfig);

    const { handleDelete, handleBulkDelete, handleExportParticipants, isBulkDeleteProcessing } = useParticipantsActions(fetchData, askConfirmation);

    const handleDetail = (item) => {
        setSelectedItem(item);
        setIsDetailOpen(true);
    };

    return (
        <div className="flex flex-col gap-2 p-4 md:p-6 min-h-[calc(100vh-80px)] select-none">
            <div className="mb-2">
                <ParticipantsHeader
                    loading={loading}
                    onRefresh={() => fetchData(true)}
                    onExport={handleExportParticipants}
                />
            </div>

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
                        onBulkAction={(type) => handleBulkDelete(selectedIds, data, setSelectedIds, setIsBulkMode, type)}
                        isProcessing={isBulkDeleteProcessing}
                    />
                )}
            </AnimatePresence>

            {isError ? (
                <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden mt-2">
                    <StateDisplay
                        type="error"
                        title="Gagal Memuat Data Peserta"
                        description="Terjadi kendala teknis saat menghubungkan ke database. Silakan coba beberapa saat lagi."
                        size="md"
                    />
                </div>
            ) : (
                <div className="mt-1 flex flex-col gap-2">
                    <AdminTable
                        activeTab="participants"
                        data={data}
                        loading={loading}
                        isFetching={isFetching}
                        isInitialized={isInitialized}
                        currentPage={currentPage}
                        itemsPerPage={itemsPerPage}
                        isBulkMode={isBulkMode}
                        selectedIds={selectedIds}
                        onSelect={toggleSelection}
                        onSelectAll={handleSelectAll}
                        onDetail={handleDetail}
                        onCopy={handleCopy}
                        onDelete={(id) => handleDelete(id, data)}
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
                isOpen={isDetailOpen}
                onClose={() => setIsDetailOpen(false)}
                selectedItem={selectedItem}
                activeTab="participants"
            />
        </div>
    );
};

export default Participants;

import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useOutletContext } from "react-router";
import AdminTable from "@/components/admin/AdminTable";
import Pagination from "@/components/admin/Pagination";
import DetailModal from "@/components/admin/DetailModal";
import StateDisplay from "@/components/admin/StateDisplay";
import TrashCleanupModal from "@/components/admin/TrashCleanupModal";
import ParticipantsHeader from "./participants/components/ParticipantsHeader";
import ParticipantsToolbar from "./participants/components/ParticipantsToolbar";
import { useParticipantsData } from "./participants/hooks/useParticipantsData";
import { useParticipantsActions } from "./participants/hooks/useParticipantsActions";
import { useAdminTrash } from "@/hooks/useAdminTrash";

const Participants = () => {
    const { user, askConfirmation, handleCopy } = useOutletContext();
    const location = useLocation();
    const navigate = useNavigate();
    const [selectedItem, setSelectedItem] = useState(null);
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    
    const dataHook = useParticipantsData(user);
    const {
        data, totalServerItems, loading, isFetching, isError, fetchData,
        searchTerm, setSearchTerm, debouncedSearch, filterStatus, setFilterStatus,
        sortConfig, setSortConfig, currentPage, setCurrentPage,
        itemsPerPage, setItemsPerPage, isInitialized, isTrashMode, setIsTrashMode, trashItemsCount
    } = dataHook;

    const { handleDelete, handleExportParticipants, handleRestore } = useParticipantsActions(fetchData, askConfirmation);
    const trash = useAdminTrash("/admin/participants", fetchData);

    useEffect(() => {
        const selectedFromSearch = location.state?.selectedItem;
        if (!selectedFromSearch) return;

        setSelectedItem(selectedFromSearch);
        setIsDetailOpen(true);
        navigate(location.pathname, { replace: true, state: null });
    }, [location.pathname, location.state, navigate]);

    return (
        <div className="flex flex-col gap-2 p-4 md:p-6 min-h-[calc(100vh-80px)] select-none">
            <ParticipantsHeader 
                loading={loading} 
                onRefresh={() => fetchData(true)} 
                onExport={() => handleExportParticipants({
                    search: debouncedSearch || "",
                    status: filterStatus || "all",
                    sortKey: sortConfig.key,
                    sortDir: sortConfig.direction,
                    isTrashMode,
                })}
                hasData={!isTrashMode && totalServerItems > 0}
            />
            <ParticipantsToolbar
                searchTerm={searchTerm} setSearchTerm={setSearchTerm}
                filterStatus={filterStatus} setFilterStatus={setFilterStatus}
                sortConfig={sortConfig} setSortConfig={setSortConfig}
                loading={loading} setCurrentPage={setCurrentPage}
                onOpenCleanup={trash.handleCleanupOpen}
                isTrashMode={isTrashMode} setIsTrashMode={setIsTrashMode} isSuperAdmin={user?.role === 'super_admin'}
                hasTrashData={trashItemsCount > 0}
                hasActiveData={totalServerItems > 0}
            />

            {isError ? (
                <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden mt-2">
                    <StateDisplay type="error" title="Gagal Memuat Data Peserta" size="md" />
                </div>
            ) : (
                <div className="mt-1 flex flex-col gap-2">
                    <AdminTable
                        activeTab="participants" data={data} loading={loading} isFetching={isFetching} isInitialized={isInitialized}
                        currentPage={currentPage} itemsPerPage={itemsPerPage} onDetail={(item) => { setSelectedItem(item); setIsDetailOpen(true); }}
                        onCopy={handleCopy} onDelete={(id) => handleDelete(id, data, isTrashMode)} onRestore={(id) => handleRestore(id, data)} isTrashMode={isTrashMode}
                    />
                    {!isError && totalServerItems > 0 && (
                        <div className="border-t border-zinc-100 mt-2">
                            <Pagination currentPage={currentPage} totalItems={totalServerItems} totalPages={Math.ceil(totalServerItems / itemsPerPage)} itemsPerPage={itemsPerPage} onPageChange={setCurrentPage} onItemsPerPageChange={setItemsPerPage} />
                        </div>
                    )}
                </div>
            )}

            <DetailModal
                isOpen={isDetailOpen}
                onClose={() => setIsDetailOpen(false)}
                selectedItem={selectedItem}
                activeTab="participants"
                user={user}
                loading={loading}
            />
            <TrashCleanupModal trash={trash} targetName="peserta" />
        </div>
    );
};

export default Participants;

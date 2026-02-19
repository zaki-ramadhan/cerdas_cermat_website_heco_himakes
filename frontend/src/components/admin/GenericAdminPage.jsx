import React, { useState } from "react";
import { useOutletContext } from "react-router";
import { AnimatePresence } from "framer-motion";

import AdminTable from "@/components/admin/AdminTable";
import Pagination from "@/components/admin/Pagination";
import AdminForms from "@/components/admin/AdminForms";
import DetailModal from "@/components/admin/DetailModal";
import StateDisplay from "@/components/admin/StateDisplay";
import { useAdminActions } from "@/hooks/useAdminActions";

const GenericAdminPage = ({
    type,
    subject,
    dataHook,
    actionsHook,
    ToolbarComponent,
    HeaderComponent,
    extraFormProps = {},
}) => {
    const { user, askConfirmation } = useOutletContext();
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formMode, setFormMode] = useState("add");
    const [editingItem, setEditingItem] = useState(null);
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);

    const {
        data, totalServerItems, loading, isError, fetchData,
        searchTerm, setSearchTerm, debouncedSearch, sortConfig, setSortConfig,
        currentPage, setCurrentPage, itemsPerPage, setItemsPerPage,
        isInitialized, paginatedData, isFetching
    } = dataHook;

    const { 
        handleDelete, handleBulkDelete, handleSelectAll,
        selectedIds, setSelectedIds, isBulkMode, setIsBulkMode 
    } = actionsHook;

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

    const handleDetail = (item) => {
        setSelectedItem(item);
        setIsDetailOpen(true);
    };

    const displayData = paginatedData || data;
    const totalItems = totalServerItems !== undefined ? totalServerItems : (Array.isArray(data) ? data.length : 0);

    return (
        <div className="flex flex-col gap-6 p-4 md:p-6 min-h-[calc(100vh-80px)]">
            {HeaderComponent && (
                <HeaderComponent 
                    loading={loading}
                    onRefresh={() => fetchData(true)}
                    onAdd={handleAdd}
                    {...dataHook}
                />
            )}

            <ToolbarComponent 
                searchTerm={searchTerm} setSearchTerm={setSearchTerm}
                sortConfig={sortConfig} setSortConfig={setSortConfig}
                isBulkMode={isBulkMode} setIsBulkMode={setIsBulkMode} setSelectedIds={setSelectedIds}
                loading={loading}
                fetchData={fetchData}
                setEditMode={(mode) => setFormMode(mode ? "edit" : "add")}
                setFormData={setEditingItem}
                setIsModalOpen={setIsFormOpen}
                {...dataHook}
            />

            <AnimatePresence>
                {isBulkMode && selectedIds.length > 0 && (
                    <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] bg-zinc-900 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-6 border border-zinc-800">
                        <span className="text-sm font-bold">{selectedIds.length} {subject} Terpilih</span>
                        <div className="h-6 w-px bg-zinc-700"></div>
                        <div className="flex gap-3">
                            <button onClick={() => setSelectedIds([])} className="text-xs font-bold hover:text-zinc-300 transition-colors">Batal</button>
                            <button 
                                onClick={() => handleBulkDelete(selectedIds, setSelectedIds, setIsBulkMode)}
                                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-md active:scale-95"
                            >
                                Hapus Masal
                            </button>
                        </div>
                    </div>
                )}
            </AnimatePresence>

            {isError ? (
                <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
                    <StateDisplay 
                        type="error" 
                        title={`Gagal Memuat ${subject}`}
                        description="Koneksi terputus atau terjadi kesalahan pada server. Silakan muat ulang halaman ini."
                        size="md"
                    />
                </div>
            ) : (
                <AdminTable 
                    activeTab={type}
                    data={displayData}
                    loading={loading}
                    isFetching={isFetching}
                    isInitialized={isInitialized}
                    currentPage={currentPage}
                    itemsPerPage={itemsPerPage}
                    isBulkMode={isBulkMode}
                    selectedIds={selectedIds}
                    onSelect={(id) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id])}
                    onSelectAll={(ids, select) => select ? handleSelectAll(debouncedSearch, dataHook.filterStatus || dataHook.filters) : setSelectedIds([])}
                    onDetail={handleDetail}
                    onEdit={handleEdit}
                    onDelete={(id) => handleDelete(id, data)}
                />
            )}

            {/* Pagination Footer */}
            {!isError && totalItems > 0 && (
                <div className="border-t border-zinc-100">
                    <Pagination 
                        currentPage={currentPage}
                        totalItems={totalItems}
                        totalPages={Math.ceil(totalItems / itemsPerPage)}
                        itemsPerPage={itemsPerPage}
                        onPageChange={setCurrentPage}
                        onItemsPerPageChange={setItemsPerPage}
                    />
                </div>
            )}

            <AdminForms 
                isOpen={isFormOpen} onClose={() => setIsFormOpen(false)}
                type={type} mode={formMode} data={editingItem}
                onSuccess={() => { setIsFormOpen(false); fetchData(); }}
                {...extraFormProps}
                {...dataHook}
            />
            <DetailModal 
                isOpen={isDetailOpen} onClose={() => setIsDetailOpen(false)}
                selectedItem={selectedItem} activeTab={type}
            />
        </div>
    );
};

export default GenericAdminPage;

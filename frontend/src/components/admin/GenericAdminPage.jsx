import React, { useState } from "react";
import { useOutletContext } from "react-router";
import { AnimatePresence } from "framer-motion";

import AdminTable from "@/components/admin/AdminTable";
import Pagination from "@/components/admin/Pagination";
import AdminForms from "@/components/admin/AdminForms";
import DetailModal from "@/components/admin/DetailModal";
import StateDisplay from "@/components/admin/StateDisplay";

const GenericAdminPage = ({
    type,
    subject,
    dataHook,
    actionsHook,
    ToolbarComponent,
    HeaderComponent,
    extraFormProps = {},
    footerContent,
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
        isInitialized, paginatedData, isFetching, isTrashMode, setIsTrashMode
    } = dataHook;

    const {
        handleDelete, handleBulkDelete, handleSelectAll,
        handleToggleActive, handleSend, handleRestore,
        selectedIds, setSelectedIds, isBulkMode, setIsBulkMode
    } = actionsHook;

    const isSuperAdmin = user?.role === 'super_admin';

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
        <div className="flex flex-col gap-2 p-4 md:p-6 min-h-[calc(100vh-80px)] select-none">
            {HeaderComponent && (
                <div className="mb-2">
                    <HeaderComponent 
                        loading={loading}
                        onRefresh={() => fetchData(true)}
                        onAdd={handleAdd}
                        isTrashMode={isTrashMode}
                        setIsTrashMode={setIsTrashMode}
                        isSuperAdmin={isSuperAdmin}
                        {...dataHook}
                    />
                </div>
            )}

            <ToolbarComponent 
                searchTerm={searchTerm} setSearchTerm={setSearchTerm}
                sortConfig={sortConfig} setSortConfig={setSortConfig}
                isBulkMode={isBulkMode} setIsBulkMode={setIsBulkMode} setSelectedIds={setSelectedIds}
                isTrashMode={isTrashMode} setIsTrashMode={setIsTrashMode}
                isSuperAdmin={isSuperAdmin}
                loading={loading}
                fetchData={fetchData}
                setEditMode={(mode) => setFormMode(mode ? "edit" : "add")}
                setFormData={setEditingItem}
                setIsModalOpen={setIsFormOpen}
                hideBulkMode={totalItems === 0}
                {...dataHook}
            />

            <AnimatePresence>
                {isBulkMode && selectedIds.length > 0 && (
                    <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] bg-zinc-900 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-6 border border-zinc-800">
                        <span className="text-sm font-bold">{selectedIds.length} {subject} Terpilih {isTrashMode && "(Arsip)"}</span>
                        <div className="h-6 w-px bg-zinc-700"></div>
                        <div className="flex gap-3">
                            <button onClick={() => setSelectedIds([])} className="text-xs font-bold hover:text-zinc-300 transition-colors cursor-pointer">Batal</button>
                            {isTrashMode ? (
                                <button 
                                    onClick={() => handleBulkDelete(selectedIds, data, setSelectedIds, setIsBulkMode, "restore")}
                                    className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer"
                                >
                                    Pulihkan Masal
                                </button>
                            ) : (
                                <button 
                                    onClick={() => handleBulkDelete(selectedIds, data, setSelectedIds, setIsBulkMode)}
                                    className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer"
                                >
                                    Hapus Masal
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </AnimatePresence>

            {isError ? (
                <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden mt-2">
                    <StateDisplay 
                        type="error" 
                        title={`Gagal Memuat ${subject}`}
                        description="Koneksi terputus atau terjadi kesalahan pada server. Silakan muat ulang halaman ini."
                        size="md"
                    />
                </div>
            ) : (
                <div className="mt-1">
                    <AdminTable 
                        activeTab={type}
                        data={displayData}
                        loading={loading}
                        isFetching={isFetching}
                        isInitialized={isInitialized}
                        currentPage={currentPage}
                        itemsPerPage={itemsPerPage}
                        isBulkMode={isBulkMode}
                        isTrashMode={isTrashMode}
                        selectedIds={selectedIds}
                        onSelect={(id) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id])}
                        onSelectAll={(ids, select) => {
                            if (select) {
                                handleSelectAll(debouncedSearch, dataHook.filterStatus || dataHook.filters, isTrashMode);
                            } else {
                                setSelectedIds([]);
                            }
                        }}
                        onDetail={handleDetail}
                        onEdit={handleEdit}
                        onToggleActive={handleToggleActive}
                        onSend={handleSend}
                        onRestore={handleRestore}
                        onDelete={(id) => handleDelete(id, data, isTrashMode)}
                    />
                </div>
            )}

            {footerContent}

            {!isError && totalItems > 0 && (
                <div className="border-t border-zinc-100 mt-2">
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
                {...dataHook}
                {...extraFormProps}
                isOpen={isFormOpen}
                onClose={() => setIsFormOpen(false)}
                type={type}
                mode={formMode}
                data={editingItem}
                onSuccess={() => {
                    setIsFormOpen(false);
                    fetchData();
                }}
            />
            <DetailModal 
                isOpen={isDetailOpen} onClose={() => setIsDetailOpen(false)}
                selectedItem={selectedItem} activeTab={type}
            />
        </div>
    );
};

export default GenericAdminPage;

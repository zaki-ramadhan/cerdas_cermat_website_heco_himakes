import React, { useState } from "react";
import AdminTable from "@/components/admin/AdminTable";
import DetailModal from "@/components/admin/DetailModal";

const ViolationsTableWrapper = ({
    viewMode,
    user,
    loading,
    isFetching,
    isInitialized,
    error,
    data,
    currentPage,
    itemsPerPage,
    isBulkMode,
    selectedIds,
    toggleSelection,
    handleSelectAll,
    handleDetail,
    onCopy,
    handleDelete,
    handleRestore,
    isTrashMode,
}) => {
    const [selectedItem, setSelectedItem] = useState(null);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

    const internalHandleDetail = (item) => {
        setSelectedItem(item);
        setIsDetailModalOpen(true);
    };

    return (
        <>
            <AdminTable
                activeTab="violations"
                violationViewMode={viewMode}
                user={user}
                loading={loading}
                isFetching={isFetching}
                isInitialized={isInitialized}
                error={error}
                loadingText="Pelanggaran"
                data={data}
                currentPage={currentPage}
                itemsPerPage={itemsPerPage}
                isBulkMode={isBulkMode}
                selectedIds={selectedIds}
                onSelect={toggleSelection}
                onSelectAll={handleSelectAll}
                onDetail={handleDetail || internalHandleDetail}
                onCopy={onCopy}
                onDelete={handleDelete}
                onRestore={handleRestore}
                isTrashMode={isTrashMode}
            />
            <DetailModal
                isOpen={isDetailModalOpen}
                onClose={() => setIsDetailModalOpen(false)}
                activeTab="violations"
                user={user}
                selectedItem={selectedItem}
            />
        </>
    );
};

export default ViolationsTableWrapper;

import React, { useState } from "react";
import { useOutletContext } from "react-router";
import AdminTable from "@/components/admin/AdminTable";
import Pagination from "@/components/admin/Pagination";
import FormModal from "@/components/admin/FormModal";
import StateDisplay from "@/components/admin/StateDisplay";
import TrashCleanupModal from "@/components/admin/TrashCleanupModal";
import AccessCodesToolbar from "./access-codes/components/AccessCodesToolbar";
import { useAccessCodesData } from "./access-codes/hooks/useAccessCodesData";
import { useAccessCodesActions } from "./access-codes/hooks/useAccessCodesActions";
import { useAdminTrash } from "@/hooks/useAdminTrash";
import { toJakartaDateTimeLocalValue } from "@/utils/utils";

const AccessCodes = () => {
	const { user, askConfirmation } = useOutletContext();
	const [isModalOpen, setIsModalOpen] = useState(false);
	const [editMode, setEditMode] = useState(false);
	const [formData, setFormData] = useState({});
    const [errors, setErrors] = useState({});

	const dataHook = useAccessCodesData();
	const {
		data, totalServerItems, loading, isFetching, isError, fetchData,
		searchTerm, setSearchTerm, sortConfig, setSortConfig, 
		currentPage, setCurrentPage, itemsPerPage, setItemsPerPage, isInitialized,
        isTrashMode, setIsTrashMode, trashItemsCount
	} = dataHook;

	const { handleFormSubmit, handleDelete, handleToggleActive, handleSend, handleRestore } = useAccessCodesActions(fetchData, askConfirmation);
    const trash = useAdminTrash("/admin/access-codes", fetchData);

    const formatCode = (val) => {
        if (!val) return "";
        const cleaned = val.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().substring(0, 8);
        if (cleaned.length > 4) return `${cleaned.slice(0, 4)}-${cleaned.slice(4)}`;
        return cleaned;
    };

    const handleEdit = (item) => {
        setEditMode(true);
        setFormData({
            ...item,
            code: formatCode(item.code),
            start_at: toJakartaDateTimeLocalValue(item.start_at),
            expires_at: toJakartaDateTimeLocalValue(item.expires_at),
        });
        setErrors({});
        setIsModalOpen(true);
    };

    const handleSave = (e) => handleFormSubmit(e, formData, editMode, formData, setErrors, setIsModalOpen);

	return (
		<div className="flex flex-col gap-2 p-4 md:p-6 min-h-[calc(100vh-80px)] select-none">
			<AccessCodesToolbar
				loading={loading} fetchData={fetchData} searchTerm={searchTerm} setSearchTerm={setSearchTerm}
				sortConfig={sortConfig} setSortConfig={setSortConfig} setIsModalOpen={setIsModalOpen}
				setEditMode={setEditMode} setFormData={setFormData} onOpenCleanup={trash.handleCleanupOpen}
                isTrashMode={isTrashMode} setIsTrashMode={setIsTrashMode} isSuperAdmin={user?.role === 'super_admin'}
                setCurrentPage={setCurrentPage}
                hasTrashData={trashItemsCount > 0}
                hasActiveData={totalServerItems > 0}
			/>

			{isError ? (
				<div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden mt-2">
					<StateDisplay type="error" title="Gagal Memuat Kode Akses" size="md" />
				</div>
			) : (
				<div className="mt-1 flex flex-col gap-2">
					<AdminTable
						activeTab="access-codes" data={data} loading={loading} isFetching={isFetching} isInitialized={isInitialized}
						currentPage={currentPage} itemsPerPage={itemsPerPage} onEdit={handleEdit}
						onDelete={(id) => handleDelete(id, data, isTrashMode)} onRestore={handleRestore}
						onToggleActive={handleToggleActive} onSend={handleSend} isTrashMode={isTrashMode}
					/>
					{!isError && totalServerItems > 0 && (
						<div className="border-t border-zinc-100 mt-2">
							<Pagination currentPage={currentPage} totalItems={totalServerItems} totalPages={Math.ceil(totalServerItems / itemsPerPage)} itemsPerPage={itemsPerPage} onPageChange={setCurrentPage} onItemsPerPageChange={setItemsPerPage} />
						</div>
					)}
				</div>
			)}

			<FormModal 
                isOpen={isModalOpen} 
                onClose={() => setIsModalOpen(false)} 
                onSubmit={handleSave} 
                formData={formData}
                setFormData={setFormData}
                errors={errors}
                activeTab="access-codes" 
                editMode={editMode} 
            />
            <TrashCleanupModal trash={trash} targetName="kode akses" />
		</div>
	);
};

export default AccessCodes;

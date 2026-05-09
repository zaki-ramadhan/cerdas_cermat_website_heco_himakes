import React, { useState } from "react";
import { useOutletContext } from "react-router";
import AdminTable from "@/components/admin/AdminTable";
import Pagination from "@/components/admin/Pagination";
import FormModal from "@/components/admin/FormModal";
import DetailModal from "@/components/admin/DetailModal";
import StateDisplay from "@/components/admin/StateDisplay";
import TrashCleanupModal from "@/components/admin/TrashCleanupModal";
import CategoriesToolbar from "./categories/components/CategoriesToolbar";
import { useCategoriesData } from "./categories/hooks/useCategoriesData";
import { useCategoriesActions } from "./categories/hooks/useCategoriesActions";
import { useAdminTrash } from "@/hooks/useAdminTrash";

const Categories = () => {
	const { user, askConfirmation } = useOutletContext();
	const [selectedItem, setSelectedItem] = useState(null);
	const [isModalOpen, setIsModalOpen] = useState(false);
	const [isDetailOpen, setIsDetailOpen] = useState(false);
	const [editMode, setEditMode] = useState(false);
	const [formData, setFormData] = useState({});
    const [errors, setErrors] = useState({});

	const dataHook = useCategoriesData();
	const {
		data, totalServerItems, loading, isFetching, isError, fetchData,
		searchTerm, setSearchTerm, debouncedSearch, sortConfig, setSortConfig, 
		currentPage, setCurrentPage, itemsPerPage, setItemsPerPage, isInitialized,
        isTrashMode, setIsTrashMode, trashItemsCount
	} = dataHook;

	const { handleFormSubmit, handleDelete, handleRestore } = useCategoriesActions(fetchData, askConfirmation);
    const trash = useAdminTrash("/admin/categories", fetchData);

    const handleEdit = (item) => {
        setEditMode(true);
        setFormData(item);
        setErrors({});
        setIsModalOpen(true);
    };

    const handleSave = (e) => handleFormSubmit(e, formData, editMode, formData, setErrors, setIsModalOpen);

	return (
		<div className="flex flex-col gap-2 p-4 md:p-6 min-h-[calc(100vh-80px)] select-none">
			<CategoriesToolbar
				loading={loading} fetchData={fetchData} searchTerm={searchTerm} setSearchTerm={setSearchTerm}
				sortConfig={sortConfig} setSortConfig={setSortConfig} setIsModalOpen={setIsModalOpen}
				setEditMode={setEditMode} setFormData={setFormData} onOpenCleanup={trash.handleCleanupOpen}
                isTrashMode={isTrashMode} setIsTrashMode={setIsTrashMode} isSuperAdmin={user?.role === 'super_admin'}
                hasTrashData={trashItemsCount > 0}
                hasActiveData={totalServerItems > 0}
			/>

			{isError ? (
				<div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden mt-2">
					<StateDisplay type="error" title="Gagal Memuat Data Kategori" size="md" />
				</div>
			) : (
				<div className="mt-1 flex flex-col gap-2">
					<AdminTable
						activeTab="categories" data={data} loading={loading} isFetching={isFetching} isInitialized={isInitialized}
						currentPage={currentPage} itemsPerPage={itemsPerPage} onDetail={(item) => { setSelectedItem(item); setIsDetailOpen(true); }}
						onEdit={handleEdit}
						onDelete={(id) => handleDelete(id, data, isTrashMode)} onRestore={handleRestore} isTrashMode={isTrashMode}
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
                activeTab="categories" 
                editMode={editMode} 
            />
            <DetailModal isOpen={isDetailOpen} onClose={() => setIsDetailOpen(false)} selectedItem={selectedItem} activeTab="categories" />
            <TrashCleanupModal trash={trash} targetName="kategori" />
		</div>
	);
};

export default Categories;

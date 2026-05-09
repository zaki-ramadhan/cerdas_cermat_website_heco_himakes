import React, { useState } from "react";
import { useOutletContext } from "react-router";
import AdminTable from "@/components/admin/AdminTable";
import Pagination from "@/components/admin/Pagination";
import FormModal from "@/components/admin/FormModal";
import StateDisplay from "@/components/admin/StateDisplay";
import TrashCleanupModal from "@/components/admin/TrashCleanupModal";
import DetailModal from "@/components/admin/DetailModal";
import QuestionsToolbar from "./questions/components/QuestionsToolbar";
import { useQuestionsData } from "./questions/hooks/useQuestionsData";
import { useQuestionsActions } from "./questions/hooks/useQuestionsActions";
import { useAdminTrash } from "@/hooks/useAdminTrash";

const Questions = () => {
	const { user, askConfirmation } = useOutletContext();
	const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
	const [editMode, setEditMode] = useState(false);
	const [formData, setFormData] = useState({});
    const [selectedItem, setSelectedItem] = useState(null);
    const [errors, setErrors] = useState({});
    
	const dataHook = useQuestionsData();
	const {
		data, totalServerItems, loading, isFetching, isError, fetchData,
		searchTerm, setSearchTerm, filterStatus, setFilterStatus,
		sortConfig, setSortConfig, currentPage, setCurrentPage,
		itemsPerPage, setItemsPerPage, categories, isInitialized, isTrashMode, setIsTrashMode, trashItemsCount
	} = dataHook;

	const { handleFormSubmit, handleDelete, handleRestore, isProcessing } = useQuestionsActions(fetchData, askConfirmation);
    const trash = useAdminTrash("/admin/questions", fetchData);

	const handleEdit = (item) => {
		setEditMode(true);
		setFormData({
			id: item.id,
			category_id: item.category_id,
			question_text: item.question_text,
			points: item.points,
			options: (item.options || []).map(opt => ({
				option_text: opt.option_text,
				is_correct: opt.is_correct === 1 || opt.is_correct === true
			})),
		});
        setErrors({});
		setIsModalOpen(true);
	};

    const handleDetail = (item) => {
        setSelectedItem(item);
        setIsDetailModalOpen(true);
    };

    const handleSave = (e) => handleFormSubmit(e, formData, editMode, formData, setErrors, setIsModalOpen);

	return (
		<div className="flex flex-col gap-2 p-4 md:p-6 min-h-[calc(100vh-80px)] select-none">
			<QuestionsToolbar
				loading={loading} fetchData={fetchData} searchTerm={searchTerm} setSearchTerm={setSearchTerm}
				sortConfig={sortConfig} setSortConfig={setSortConfig} setIsModalOpen={setIsModalOpen}
				setEditMode={setEditMode} setFormData={setFormData} filterStatus={filterStatus}
				setFilterStatus={setFilterStatus} categories={categories}
                onOpenCleanup={trash.handleCleanupOpen} isTrashMode={isTrashMode} setIsTrashMode={setIsTrashMode}
                isSuperAdmin={user?.role === 'super_admin'}
                hasTrashData={trashItemsCount > 0}
                hasActiveData={totalServerItems > 0}
			/>

			{isError ? (
				<div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden mt-2">
					<StateDisplay type="error" title="Gagal Memuat Data Pertanyaan" size="md" />
				</div>
			) : (
				<div className="mt-1 flex flex-col gap-2">
					<AdminTable
						activeTab="questions" data={data} loading={loading} isFetching={isFetching} isInitialized={isInitialized}
						currentPage={currentPage} itemsPerPage={itemsPerPage} onEdit={handleEdit} onDetail={handleDetail}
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
                isProcessing={isProcessing} 
                activeTab="questions" 
                editMode={editMode} 
                categories={categories} 
            />
            <DetailModal
                isOpen={isDetailModalOpen}
                onClose={() => setIsDetailModalOpen(false)}
                activeTab="questions"
                selectedItem={selectedItem}
            />
            <TrashCleanupModal trash={trash} targetName="soal" />
		</div>
	);
};

export default Questions;

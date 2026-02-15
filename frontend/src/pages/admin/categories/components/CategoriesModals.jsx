import React from "react";
import DetailModal from "@/components/admin/DetailModal";
import FormModal from "@/components/admin/FormModal";
import { CategoryForm } from "@/components/admin/AdminForms";

const CategoriesModals = ({
	selectedItem,
	isDetailModalOpen,
	setIsDetailModalOpen,
	isModalOpen,
	setIsModalOpen,
	editMode,
	formData,
	setFormData,
	formErrors,
	handleAction,
	loading,
}) => {
	return (
		<>
			<DetailModal
				isOpen={
					isDetailModalOpen
				}
				onClose={() =>
					setIsDetailModalOpen(
						false,
					)
				}
				title="Detail Kategori"
				data={
					selectedItem
				}
				type="category"
			/>

			<FormModal
				isOpen={
					isModalOpen
				}
				onClose={() =>
					setIsModalOpen(
						false,
					)
				}
				title={
					editMode
						? "Edit Kategori"
						: "Tambah Kategori"
				}
				onSubmit={
					handleAction
				}
				loading={
					loading
				}
			>
				<CategoryForm
					formData={
						formData
					}
					setFormData={
						setFormData
					}
					errors={
						formErrors
					}
				/>
			</FormModal>
		</>
	);
};

export default CategoriesModals;

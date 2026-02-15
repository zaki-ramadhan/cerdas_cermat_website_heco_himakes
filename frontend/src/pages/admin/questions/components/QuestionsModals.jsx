import React from "react";
import DetailModal from "@/components/admin/DetailModal";
import FormModal from "@/components/admin/FormModal";
import { QuestionForm } from "@/components/admin/AdminForms";

const QuestionsModals = ({
	isDetailModalOpen,
	setIsDetailModalOpen,
	selectedItem,
	isModalOpen,
	setIsModalOpen,
	editMode,
	formData,
	setFormData,
	formErrors,
	handleFormSubmit,
	loading,
	categories,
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
				title="Detail Pertanyaan"
				data={
					selectedItem
				}
				type="question"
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
						? "Edit Pertanyaan"
						: "Tambah Pertanyaan"
				}
				onSubmit={
					handleFormSubmit
				}
				loading={
					loading
				}
				size="xl"
			>
				<QuestionForm
					formData={
						formData
					}
					setFormData={
						setFormData
					}
					errors={
						formErrors
					}
					categories={
						categories
					}
				/>
			</FormModal>
		</>
	);
};

export default QuestionsModals;

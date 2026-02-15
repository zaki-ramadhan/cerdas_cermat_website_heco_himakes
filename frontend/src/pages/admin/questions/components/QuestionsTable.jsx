import React from "react";
import AdminTable from "@/components/admin/AdminTable";

const QuestionsTable = ({
	loading,
	isError,
	data,
	currentPage,
	itemsPerPage,
	isBulkMode,
	selectedIds,
	toggleSelect,
	openDetail,
	openEditModal,
	handleDelete,
	handleSelectAll,
}) => {
	return (
		<AdminTable
			activeTab="questions"
			loading={
				loading
			}
			error={
				isError
			}
			data={
				data
			}
			currentPage={
				currentPage
			}
			itemsPerPage={
				itemsPerPage
			}
			isBulkMode={
				isBulkMode
			}
			selectedIds={
				selectedIds
			}
			onSelect={
				toggleSelect
			}
			onSelectAll={
				handleSelectAll
			}
			onDetail={
				openDetail
			}
			onEdit={
				openEditModal
			}
			onDelete={
				handleDelete
			}
		/>
	);
};

export default QuestionsTable;

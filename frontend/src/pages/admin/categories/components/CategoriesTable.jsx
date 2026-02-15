import React from "react";
import AdminTable from "@/components/admin/AdminTable";

const CategoriesTable = ({
	loading,
	isError,
	data,
	currentPage,
	itemsPerPage,
	isBulkMode,
	selectedIds,
	setSelectedIds,
	setSelectedItem,
	setIsDetailModalOpen,
	setEditMode,
	setFormData,
	setIsModalOpen,
	handleDelete,
	handleSelectAll,
}) => {
	return (
		<AdminTable
			activeTab="categories"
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
			onSelect={(
				id,
			) =>
				setSelectedIds(
					(
						prev,
					) =>
						prev.includes(
							id,
						)
							? prev.filter(
									(
										i,
									) =>
										i !==
										id,
								)
							: [
									...prev,
									id,
								],
				)
			}
			onSelectAll={
				handleSelectAll
			}
			onDetail={(
				item,
			) => {
				setSelectedItem(
					item,
				);
				setIsDetailModalOpen(
					true,
				);
			}}
			onEdit={(
				item,
			) => {
				setEditMode(
					true,
				);
				setFormData(
					item,
				);
				setIsModalOpen(
					true,
				);
			}}
			onDelete={
				handleDelete
			}
		/>
	);
};

export default CategoriesTable;

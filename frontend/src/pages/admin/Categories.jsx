import React from "react";
import { useOutletContext } from "react-router";
import GenericAdminPage from "@/components/admin/GenericAdminPage";
import CategoriesToolbar from "./categories/components/CategoriesToolbar";
import { useCategoriesData } from "./categories/hooks/useCategoriesData";
import { useCategoriesActions } from "./categories/hooks/useCategoriesActions";
import { useAdminActions } from "@/hooks/useAdminActions";

const Categories = () => {
    const { askConfirmation } = useOutletContext();
	const dataHook = useCategoriesData();
    const { fetchData } = dataHook;
    const { deleteItem } = useAdminActions(fetchData);
    const actionsHook = useCategoriesActions(fetchData, askConfirmation, deleteItem);

	return (
		<GenericAdminPage 
			type="categories"
			subject="Kategori"
			dataHook={dataHook}
			actionsHook={actionsHook}
			ToolbarComponent={CategoriesToolbar}
		/>
	);
};

export default Categories;

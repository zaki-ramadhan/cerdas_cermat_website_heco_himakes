import { useOutletContext } from "react-router";
import { useAdminActions } from "@/hooks/useAdminActions";
import { useAutoRefresh } from "@/hooks/useAutoRefresh";

import { useCategoriesData } from "./useCategoriesData";
import { useCategoriesForm } from "./useCategoriesForm";
import { useCategoriesActions } from "./useCategoriesActions.jsx";

export const useCategoriesLogic = () => {
    const { askConfirmation } = useOutletContext();

    const dataLogic = useCategoriesData();
    const { fetchData } = dataLogic;

    const { deleteItem, createOrUpdate } = useAdminActions(fetchData);

    const formLogic = useCategoriesForm(createOrUpdate);

    const actionsLogic = useCategoriesActions(fetchData, askConfirmation, deleteItem, formLogic);

    const { isAutoRefresh, countdown, toggleAutoRefresh } = useAutoRefresh(() => fetchData(false, true));

    return {
        ...dataLogic,
        ...formLogic,
        ...actionsLogic,
        isAutoRefresh,
        countdown,
        toggleAutoRefresh
    };
};

import { useOutletContext } from "react-router";
import { useAdminActions } from "@/hooks/useAdminActions";
import { useAutoRefresh } from "@/hooks/useAutoRefresh";

// Sub-hooks
import { useCategoriesData } from "./useCategoriesData";
import { useCategoriesForm } from "./useCategoriesForm";
import { useCategoriesActions } from "./useCategoriesActions.jsx";

export const useCategoriesLogic = () => {
    const { askConfirmation } = useOutletContext();

    // 1. Data Management
    const dataLogic = useCategoriesData();
    const { fetchData } = dataLogic;

    // 2. Admin Actions Hook
    const { deleteItem, createOrUpdate } = useAdminActions(fetchData);

    // 3. Form Management
    const formLogic = useCategoriesForm(createOrUpdate);

    // 4. Actions Management
    const actionsLogic = useCategoriesActions(fetchData, askConfirmation, deleteItem, formLogic);

    // 5. Auto Refresh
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

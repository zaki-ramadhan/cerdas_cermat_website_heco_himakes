import { useOutletContext } from "react-router";
import { useAdminActions } from "@/hooks/useAdminActions";
import { useAutoRefresh } from "@/hooks/useAutoRefresh";

// Sub-hooks
import { useQuestionsData } from "./useQuestionsData";
import { useQuestionsForm } from "./useQuestionsForm";
import { useQuestionsActions } from "./useQuestionsActions.jsx";

export const useQuestionsLogic = () => {
    const { askConfirmation } = useOutletContext();

    // 1. Data Management
    const dataLogic = useQuestionsData();
    const { fetchData } = dataLogic;

    // 2. Admin Actions Hook (Core CRUD)
    const { deleteItem, createOrUpdate } = useAdminActions(() => fetchData("silent"));

    // 3. Form Management
    const formLogic = useQuestionsForm(createOrUpdate);

    // 4. Actions Management
    const actionsLogic = useQuestionsActions(fetchData, askConfirmation, deleteItem, formLogic);

    // 5. Auto Refresh
    const { isAutoRefresh, countdown, toggleAutoRefresh } = useAutoRefresh(() => fetchData("auto"));

    return {
        ...dataLogic,
        ...formLogic,
        ...actionsLogic,
        isAutoRefresh,
        countdown,
        toggleAutoRefresh
    };
};

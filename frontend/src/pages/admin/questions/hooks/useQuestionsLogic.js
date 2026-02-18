import { useOutletContext } from "react-router";
import { useAdminActions } from "@/hooks/useAdminActions";
import { useAutoRefresh } from "@/hooks/useAutoRefresh";

import { useQuestionsData } from "./useQuestionsData";
import { useQuestionsForm } from "./useQuestionsForm";
import { useQuestionsActions } from "./useQuestionsActions.jsx";

export const useQuestionsLogic = () => {
    const { askConfirmation } = useOutletContext();

    const dataLogic = useQuestionsData();
    const { fetchData } = dataLogic;

    const { deleteItem, createOrUpdate } = useAdminActions(() => fetchData("silent"));

    const formLogic = useQuestionsForm(createOrUpdate);

    const actionsLogic = useQuestionsActions(fetchData, askConfirmation, deleteItem, formLogic);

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

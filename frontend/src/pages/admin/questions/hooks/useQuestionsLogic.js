import { useOutletContext } from "react-router";
import { useAdminActions } from "@/hooks/useAdminActions";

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

    return {
        ...dataLogic,
        ...formLogic,
        ...actionsLogic
    };
};

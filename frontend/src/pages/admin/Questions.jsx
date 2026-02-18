import React from "react";
import { useOutletContext } from "react-router";
import GenericAdminPage from "@/components/admin/GenericAdminPage";
import QuestionsToolbar from "./questions/components/QuestionsToolbar";
import { useQuestionsData } from "./questions/hooks/useQuestionsData";
import { useQuestionsActions } from "./questions/hooks/useQuestionsActions";
import { useAdminActions } from "@/hooks/useAdminActions";

const Questions = () => {
    const { askConfirmation } = useOutletContext();
	const dataHook = useQuestionsData();
    const { fetchData } = dataHook;
    const { deleteItem } = useAdminActions(fetchData);
    const actionsHook = useQuestionsActions(fetchData, askConfirmation, deleteItem);

	return (
		<GenericAdminPage 
			type="questions"
			subject="Soal"
			dataHook={dataHook}
			actionsHook={actionsHook}
			ToolbarComponent={QuestionsToolbar}
		/>
	);
};

export default Questions;

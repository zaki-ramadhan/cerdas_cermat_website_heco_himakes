import React from "react";
import { useOutletContext } from "react-router";
import GenericAdminPage from "@/components/admin/GenericAdminPage";
import AccessCodesToolbar from "./access-codes/components/AccessCodesToolbar";
import AccessCodesHeader from "./access-codes/components/AccessCodesHeader";
import { useAccessCodesData } from "./access-codes/hooks/useAccessCodesData";
import { useAccessCodesActions } from "./access-codes/hooks/useAccessCodesActions";

const AccessCodes = () => {
    const { askConfirmation } = useOutletContext();
    const dataHook = useAccessCodesData();
    const actionsHook = useAccessCodesActions(dataHook.fetchData, askConfirmation);

    return (
        <GenericAdminPage 
            type="access-codes"
            subject="Kode Akses"
            dataHook={dataHook}
            actionsHook={actionsHook}
            ToolbarComponent={AccessCodesToolbar}
            HeaderComponent={AccessCodesHeader}
        />
    );
};

export default AccessCodes;

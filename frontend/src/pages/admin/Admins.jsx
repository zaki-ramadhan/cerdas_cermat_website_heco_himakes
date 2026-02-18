import React from "react";
import { useOutletContext } from "react-router";
import GenericAdminPage from "@/components/admin/GenericAdminPage";
import AdminsToolbar from "./admins/components/AdminsToolbar";
import AdminsHeader from "./admins/components/AdminsHeader";
import { useAdminsData } from "./admins/hooks/useAdminsData";
import { useAdminsActions } from "./admins/hooks/useAdminsActions";

const Admins = () => {
    const { askConfirmation } = useOutletContext();
    const dataHook = useAdminsData();
    const actionsHook = useAdminsActions(dataHook.fetchData, askConfirmation);

    return (
        <GenericAdminPage 
            type="admins"
            subject="Administrator"
            dataHook={dataHook}
            actionsHook={actionsHook}
            ToolbarComponent={AdminsToolbar}
            HeaderComponent={AdminsHeader}
        />
    );
};

export default Admins;

import React from "react";
import GenericAdminPage from "@/components/admin/GenericAdminPage";
import AuditLogsHeader from "./audit-logs/components/AuditLogsHeader";
import AuditLogsToolbar from "./audit-logs/components/AuditLogsToolbar";
import { useAuditLogsData } from "./audit-logs/hooks/useAuditLogsData";
import { useAuditLogsActions } from "./audit-logs/hooks/useAuditLogsActions";

const AuditLogs = () => {
    const dataHook = useAuditLogsData();
    const actionsHook = useAuditLogsActions();

    return (
        <GenericAdminPage 
            type="audit-logs"
            subject="Log Aktivitas"
            dataHook={dataHook}
            actionsHook={actionsHook}
            ToolbarComponent={AuditLogsToolbar}
            HeaderComponent={AuditLogsHeader}
        />
    );
};

export default AuditLogs;

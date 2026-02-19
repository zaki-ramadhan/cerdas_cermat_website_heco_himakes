import React, { useState } from "react";
import HeaderActions from "@/components/admin/HeaderActions";
import { Trash2 } from "lucide-react";
import { Button, Tooltip } from "@/components/ui";
import CleanupLogsModal from "./CleanupLogsModal";

const AuditLogsHeader = ({ loading, onRefresh }) => {
    const [isCleanupOpen, setIsCleanupOpen] = useState(false);

    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
            <div>
                <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">Audit Log Aktivitas</h1>
                <p className="text-sm text-zinc-500 mt-1 font-medium">Rekaman jejak digital aksi administrator</p>
            </div>
            <HeaderActions>
                <Tooltip content="Bersihkan Log" side="bottom" disabled={loading}>
                    <Button
                        variant="secondary"
                        onClick={() => setIsCleanupOpen(true)}
                        disabled={loading}
                        className="h-10 w-10 p-0 text-red-600 border-red-100 hover:bg-red-50 hover:text-red-700 hover:border-red-200"
                    >
                        <Trash2 size={18} />
                    </Button>
                </Tooltip>

                <HeaderActions.Refresh 
                    loading={loading}
                    onClick={onRefresh}
                />
            </HeaderActions>

            <CleanupLogsModal 
                isOpen={isCleanupOpen} 
                onClose={() => setIsCleanupOpen(false)}
                onCleanupSuccess={onRefresh}
            />
        </div>
    );
};

export default AuditLogsHeader;

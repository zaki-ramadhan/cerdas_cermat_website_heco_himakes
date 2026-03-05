import React from 'react';
import { Plus, RefreshCw, FileDown, Video, Send, Loader2 } from "lucide-react";
import { Button, Tooltip } from "@/components/ui";
import { cn } from "@/utils/utils";

const HeaderActions = ({ children, className }) => (
    <div className={cn("flex items-center flex-wrap gap-3", className)}>
        {children}
    </div>
);

HeaderActions.Refresh = ({ loading, onClick, disabled }) => (
    <Tooltip content="Refresh Data" side="bottom" disabled={loading || disabled}>
        <Button
            variant="secondary"
            onClick={onClick}
            disabled={loading || disabled}
            className="h-10 w-10 p-0 bg-white border border-zinc-200 enabled:hover:bg-zinc-50 shadow-sm enabled:active:scale-95 disabled:cursor-wait"
        >
            <RefreshCw size={18} className={cn("transition-all", loading && "animate-spin")} />
        </Button>
    </Tooltip>
);

HeaderActions.Export = ({ onClick, loading, disabled, tooltip = "Ekspor Data ke Excel" }) => (
    <Tooltip content={tooltip} side="bottom" disabled={loading || disabled}>
        <button
            disabled={loading || disabled}
            onClick={onClick}
            className="h-10 w-10 flex items-center justify-center rounded-lg transition-all bg-emerald-600 text-white border border-emerald-600 shadow-sm enabled:cursor-pointer enabled:active:scale-90 enabled:hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-wait"
        >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <FileDown size={18} />}
        </button>
    </Tooltip>
);

HeaderActions.Send = ({ onClick, loading, disabled, tooltip = "Kirim Hasil" }) => (
    <Tooltip content={tooltip} side="bottom" disabled={loading || disabled}>
        <button
            onClick={onClick}
            disabled={loading || disabled}
            className={cn(
                "h-10 w-10 flex items-center justify-center rounded-lg transition-all border shadow-sm enabled:active:scale-95 disabled:opacity-50 disabled:cursor-wait",
                "bg-blue-600 text-white border-blue-600 enabled:hover:bg-blue-700",
                !(loading || disabled) && "enabled:cursor-pointer"
            )}
        >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
        </button>
    </Tooltip>
);

HeaderActions.Add = ({ label = "Tambah", onClick, loading, disabled }) => (
    <Button
        onClick={onClick}
        disabled={loading || disabled}
        className="h-10 pl-3 pr-5 bg-zinc-950 text-white rounded-lg font-semibold enabled:hover:bg-zinc-900 shadow-sm enabled:active:scale-95 disabled:opacity-50 disabled:cursor-wait whitespace-nowrap"
    >
        <Plus size={18} className="mr-2" /> {label}
    </Button>
);

export default HeaderActions;

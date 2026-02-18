import React from 'react';
import { Plus, RefreshCw, FileDown, Video, Radio, Send } from "lucide-react";
import { Button, Tooltip } from "@/components/ui";
import { cn } from "@/utils/utils";

/**
 * Kontainer aksi header (Menjaga gap dan layout tetap konsisten)
 */
const HeaderActions = ({ children, className }) => (
    <div className={cn("flex items-center flex-wrap gap-3", className)}>
        {children}
    </div>
);

/**
 * Watch Live Button
 * Menggunakan gaya asli: rounded-lg, font-bold (bukan uppercase), dan animate-pulse saat aktif.
 */
HeaderActions.WatchLive = ({ isActive, countdown, onClick, loading, disabled }) => (
    <Tooltip content={isActive ? "Matikan Live Update" : "Aktifkan Live Update"} side="bottom" disabled={loading || disabled}>
        <button
            onClick={onClick}
            disabled={loading || disabled}
            className={cn(
                "flex items-center gap-2 px-3 h-10 rounded-lg text-xs font-bold transition-all border shadow-sm enabled:active:scale-95 disabled:opacity-50 disabled:cursor-wait",
                isActive 
                    ? "bg-red-600 text-white border-red-600 animate-pulse" 
                    : "bg-white text-zinc-400 border-zinc-200 enabled:hover:text-zinc-600",
                !(loading || disabled) && "enabled:cursor-pointer"
            )}
        >
            {isActive ? (
                <>
                    <Radio size={16} className="animate-pulse" />
                    <span className="whitespace-nowrap">LIVE NOW ({countdown}s)</span>
                </>
            ) : (
                <>
                    <Video size={16} />
                    <span className="whitespace-nowrap">WATCH LIVE</span>
                </>
            )}
        </button>
    </Tooltip>
);

/**
 * Refresh Button
 * Gaya: Kotak (h-10 w-10), putih, border zinc-200.
 */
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

/**
 * Export Button
 * Gaya: Emerald-600, h-10 w-10.
 */
HeaderActions.Export = ({ onClick, loading, disabled, tooltip = "Ekspor Data ke Excel" }) => (
    <Tooltip content={tooltip} side="bottom" disabled={loading || disabled}>
        <button
            disabled={loading || disabled}
            onClick={onClick}
            className="h-10 w-10 flex items-center justify-center rounded-lg transition-all bg-emerald-600 text-white border border-emerald-600 shadow-sm enabled:cursor-pointer enabled:active:scale-90 enabled:hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-wait"
        >
            <FileDown size={18} />
        </button>
    </Tooltip>
);

/**
 * Send Button
 * Gaya: Blue-600, h-10 w-10.
 */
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
            <Send size={18} />
        </button>
    </Tooltip>
);

/**
 * Add Button
 * Gaya: Zinc-950, rounded-lg, font-semibold.
 */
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

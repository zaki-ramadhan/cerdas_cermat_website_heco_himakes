import React from "react";
import { RefreshCw, FileDown, Video, Radio } from "lucide-react";
import { Button, Tooltip } from "@/components/ui";
import { cn } from "@/utils/utils";

const ViolationsHeader = ({ loading, isAutoRefresh, toggleAutoRefresh, countdown, onRefresh, onExport }) => {
    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
            <div>
                <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">
                    Daftar Pelanggaran
                </h1>
                <p className="text-sm text-zinc-500 mt-1 font-medium">
                    Monitoring aktivitas mencurigakan peserta
                </p>
            </div>
            <div className="flex items-center flex-wrap gap-3">
                <Tooltip
                    content={isAutoRefresh ? "Matikan Live Update" : "Aktifkan Live Update"}
                    side="bottom"
                    disabled={loading}
                >
                    <button
                        onClick={toggleAutoRefresh}
                        disabled={loading}
                        className={cn(
                            "flex items-center gap-2 px-3 h-10 rounded-lg text-xs font-bold transition-all border shadow-sm enabled:active:scale-95 disabled:opacity-50 disabled:cursor-wait",
                            isAutoRefresh
                                ? "bg-red-600 text-white border-red-600 animate-pulse"
                                : "bg-white text-zinc-400 border-zinc-200 enabled:hover:text-zinc-600",
                            !loading && "enabled:cursor-pointer"
                        )}
                    >
                        {isAutoRefresh ? (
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
                <Tooltip content="Refresh Data" side="bottom" disabled={loading}>
                    <Button
                        variant="secondary"
                        onClick={onRefresh}
                        disabled={loading}
                        className="h-10 w-10 p-0 enabled:active:scale-95 disabled:opacity-50 disabled:cursor-wait bg-white border border-zinc-200 enabled:hover:bg-zinc-50 shadow-sm"
                    >
                        <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
                    </Button>
                </Tooltip>
                <Tooltip content="Ekspor Data Pelanggaran ke Excel" side="bottom" disabled={loading}>
                    <button
                        disabled={loading}
                        onClick={onExport}
                        className="h-10 w-10 flex items-center justify-center rounded-lg transition-all bg-emerald-600 text-white border border-emerald-600 shadow-sm enabled:cursor-pointer enabled:active:scale-90 enabled:hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-wait"
                    >
                        <FileDown size={18} />
                    </button>
                </Tooltip>
            </div>
        </div>
    );
};

export default ViolationsHeader;

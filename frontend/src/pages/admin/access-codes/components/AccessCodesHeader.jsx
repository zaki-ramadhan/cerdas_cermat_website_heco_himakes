import React from "react";
import { Plus, RefreshCw, Video, Radio } from "lucide-react";
import { Button, Tooltip } from "@/components/ui";
import { cn } from "@/utils/utils";

const AccessCodesHeader = ({ loading, isAutoRefresh, toggleAutoRefresh, countdown, onRefresh, onAdd }) => {
    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
            <div>
                <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">
                    Kode Akses
                </h1>
                <p className="text-sm text-zinc-500 mt-1 font-medium">
                    Manajemen token & pengaturan kode otomatis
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
                                : "bg-white text-zinc-400 border-zinc-200 hover:text-zinc-600",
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
                        className="h-10 w-10 p-0 bg-white border border-zinc-200 enabled:hover:bg-zinc-50 shadow-sm enabled:active:scale-95 disabled:opacity-50 disabled:cursor-wait"
                    >
                        <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
                    </Button>
                </Tooltip>
                <Button
                    disabled={loading}
                    onClick={onAdd}
                    className="h-10 pl-3 pr-5 bg-zinc-900 text-white rounded-lg font-semibold enabled:hover:bg-zinc-800 shadow-sm enabled:active:scale-95 disabled:opacity-50 disabled:cursor-wait whitespace-nowrap"
                >
                    <Plus size={18} className="mr-2" /> Tambah Kode
                </Button>
            </div>
        </div>
    );
};

export default AccessCodesHeader;

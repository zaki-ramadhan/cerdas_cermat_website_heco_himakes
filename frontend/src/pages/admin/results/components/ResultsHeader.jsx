import React from "react";
import { RefreshCw, Video, Radio, FileDown, Send } from "lucide-react";
import { Button, Tooltip } from "@/components/ui";
import { cn } from "@/utils/utils";

const ResultsHeader = ({ loading, isAutoRefresh, toggleAutoRefresh, countdown, onRefresh, onExport, onSendResults, hasActiveTask }) => {
    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6">
            <div>
                <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">Hasil Ujian</h1>
                <p className="text-sm text-zinc-500 mt-1 font-medium">Rekapitulasi nilai dan performa peserta ujian</p>
            </div>
            <div className="flex items-center flex-wrap gap-3">
                <Tooltip content={isAutoRefresh ? "Matikan Live Update" : "Aktifkan Live Update"} side="bottom" disabled={loading}>
                    <button
                        onClick={toggleAutoRefresh}
                        disabled={loading}
                        className={cn(
                            "flex items-center gap-2 px-3 h-10 rounded-lg text-xs font-bold transition-all border shadow-sm enabled:active:scale-95 disabled:opacity-50 disabled:cursor-wait",
                            isAutoRefresh ? "bg-red-600 text-white border-red-600" : "bg-white text-zinc-400 border-zinc-200 hover:text-zinc-600",
                            !loading && "cursor-pointer"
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
                        className="h-10 w-10 p-0 bg-white border border-zinc-200 enabled:hover:bg-zinc-50 shadow-sm enabled:active:scale-95 disabled:cursor-wait"
                    >
                        <RefreshCw size={18} className={cn("transition-all", loading && "animate-spin")} />
                    </Button>
                </Tooltip>
                <Tooltip content="Ekspor Hasil Ujian ke Excel" side="bottom" disabled={loading}>
                    <button
                        disabled={loading}
                        onClick={onExport}
                        className="h-10 w-10 flex items-center justify-center rounded-lg transition-all bg-emerald-600 text-white border border-emerald-600 shadow-sm enabled:cursor-pointer enabled:active:scale-90 enabled:hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-wait"
                    >
                        <FileDown size={18} />
                    </button>
                </Tooltip>
                <Tooltip content={hasActiveTask ? "Proses pengiriman sedang berjalan..." : "Kirim Hasil ke Email Peserta"} side="bottom" disabled={hasActiveTask || loading}>
                    <button
                        onClick={onSendResults}
                        disabled={hasActiveTask || loading}
                        className={cn(
                            "h-10 w-10 flex items-center justify-center rounded-lg transition-all border shadow-sm enabled:active:scale-95 disabled:opacity-50 disabled:cursor-wait",
                            "bg-blue-600 text-white border-blue-600 enabled:hover:bg-blue-700",
                            !(hasActiveTask || loading) && "enabled:cursor-pointer"
                        )}
                    >
                        <Send size={18} />
                    </button>
                </Tooltip>
            </div>
        </div>
    );
};

export default ResultsHeader;

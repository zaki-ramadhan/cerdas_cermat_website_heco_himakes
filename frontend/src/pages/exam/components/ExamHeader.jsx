import React from "react";
import { Loader2, CloudOff, Check, WifiOff, Maximize, Clock } from "lucide-react";
import { Button } from "@/components/ui";
import { cn } from "@/utils/utils";
import { participantMicroLabelClass } from "@/utils/participantTypography";

const SyncStatus = ({ status }) => {
    const configs = {
        saving: {
            icon: Loader2,
            text: "Menyimpan...",
            color: "text-blue-600",
            animate: "animate-pulse",
            iconAnimate: "animate-spin"
        },
        error: {
            icon: CloudOff,
            text: "Gagal Simpan",
            color: "text-red-600",
            animate: "",
            iconAnimate: ""
        },
        synced: {
            icon: Check,
            text: "Tersimpan",
            color: "text-green-600",
            animate: "",
            iconAnimate: ""
        }
    };

    const config = configs[status] || configs.synced;
    const Icon = config.icon;

    return (
        <div className={cn("flex items-center gap-2", config.color, config.animate)}>
            <Icon size={12} className={config.iconAnimate} />
            <span className={participantMicroLabelClass}>{config.text}</span>
        </div>
    );
};

const ExamHeader = ({ syncStatus, isOffline, isFullScreen, requestFullscreen, timeLeft, formatTime, loading, requiresFullscreen = true }) => {
    return (
        <header className="h-16 bg-white border-b border-zinc-100 flex items-center justify-between px-6 sticky top-0 z-20 shadow-sm">
            <div className="flex items-center gap-2">
                <img src="/LOGO HIMAKES.PNG" alt="Logo" className="w-10 h-10 object-contain" />
                <div className="hidden md:flex items-center px-3 py-1 bg-zinc-50 rounded-full border border-zinc-100">
                    <SyncStatus status={syncStatus} />
                </div>
            </div>
            <div className="flex items-center gap-4">
                {isOffline && (
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-red-600 text-white rounded-lg animate-bounce shadow-lg">
                        <WifiOff size={14} />
                        <span className="text-xs font-bold uppercase">Koneksi Terputus!</span>
                    </div>
                )}
                {requiresFullscreen && !isFullScreen && <Button variant="outline" size="sm" onClick={requestFullscreen} className="bg-red-50 text-red-600 border-red-100 animate-pulse"><Maximize size={14} className="mr-2" /> Fullscreen</Button>}
                {!loading && (
                    <div className={cn(
                        "px-3 py-1.5 rounded-lg font-bold text-base shadow-sm border flex items-center gap-2 transition-all",
                        timeLeft < 300
                            ? "bg-red-600 text-white border-red-500 animate-pulse"
                            : "bg-zinc-50 text-zinc-800 border-zinc-200"
                    )}>
                        <Clock size={16} className={cn(timeLeft < 300 ? "text-white" : "text-blue-600")} />
                        <span className="tracking-tight tabular-nums">{formatTime(timeLeft)}</span>
                    </div>
                )}
            </div>
        </header>
    );
};

export default ExamHeader;

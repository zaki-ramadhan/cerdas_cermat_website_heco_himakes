import React from "react";
import { Loader2, CloudOff, Check, WifiOff, Maximize, Clock } from "lucide-react";
import { Button } from "@/components/ui";
import { cn } from "@/utils/utils";

const ExamHeader = ({ syncStatus, isOffline, isFullScreen, requestFullscreen, timeLeft, formatTime, loading }) => {
    return (
        <header className="h-16 bg-white border-b border-zinc-100 flex items-center justify-between px-6 sticky top-0 z-20 shadow-sm">
            <div className="flex items-center gap-4">
                <img src="/LOGO HIMAKES.PNG" alt="Logo" className="w-8 h-8 object-contain" />
                <div className="font-bold text-lg tracking-tight">Heco <span className="text-blue-600">by Himakes</span></div>
                <div className="hidden md:flex items-center ml-4 px-3 py-1 bg-zinc-50 rounded-full border border-zinc-100">
                    {syncStatus === 'saving' ? (
                        <div className="flex items-center gap-2 text-blue-600 animate-pulse">
                            <Loader2 size={12} className="animate-spin" />
                            <span className="text-[10px] font-bold uppercase tracking-wider">Menyimpan...</span>
                        </div>
                    ) : syncStatus === 'error' ? (
                        <div className="flex items-center gap-2 text-red-600">
                            <CloudOff size={12} />
                            <span className="text-[10px] font-bold uppercase tracking-wider">Gagal Simpan</span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2 text-green-600">
                            <Check size={12} />
                            <span className="text-[10px] font-bold uppercase tracking-wider">Tersimpan</span>
                        </div>
                    )}
                </div>
            </div>
            <div className="flex items-center gap-4">
                {isOffline && (
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-red-600 text-white rounded-lg animate-bounce shadow-lg">
                        <WifiOff size={14} />
                        <span className="text-xs font-bold uppercase">Koneksi Terputus!</span>
                    </div>
                )}
                {!isFullScreen && <Button variant="outline" size="sm" onClick={requestFullscreen} className="bg-red-50 text-red-600 border-red-100 animate-pulse"><Maximize size={14} className="mr-2" /> Fullscreen</Button>}
                {!loading && <div className={cn("px-4 py-1.5 rounded-md font-mono font-bold text-lg border", timeLeft < 300 ? "text-red-600 border-red-50 bg-red-50" : "text-zinc-700 border-zinc-100 bg-white")}><Clock className="inline-block w-4 h-4 mr-2 mb-0.5" />{formatTime(timeLeft)}</div>}
            </div>
        </header>
    );
};

export default ExamHeader;

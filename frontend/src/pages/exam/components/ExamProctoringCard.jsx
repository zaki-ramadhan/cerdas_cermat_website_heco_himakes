import React, { useEffect, useRef, useState } from "react";
import Webcam from 'react-webcam';
import { Card } from "@/components/ui";
import { PictureInPicture2 } from "lucide-react";
import { cn } from "@/utils/utils";
import { toast } from "react-toastify";

const ExamProctoringCard = ({ webcamRef, onUserMedia, user, isSimulation, isLowLight = false }) => {
    const [webcamStream, setWebcamStream] = useState(null);
    const pipVideoRef = useRef(null);

    useEffect(() => {
        const v = pipVideoRef.current;
        if (!v) return;
        v.srcObject = webcamStream || null;
        return () => {
            try { v.srcObject = null; } catch (e) { /* ignore */ }
        };
    }, [webcamStream]);

    const handleTogglePiP = async () => {
        const videoEl = pipVideoRef.current;
        if (!videoEl || !webcamStream) {
            toast.error("Kamera belum siap.", { autoClose: 2000 });
            return;
        }

        try {
            if (!document.pictureInPictureEnabled || typeof videoEl.requestPictureInPicture !== 'function') {
                toast.warn("Browser tidak mendukung mode jendela mengambang (Picture-in-Picture).", { autoClose: 3000 });
                return;
            }

            if (document.pictureInPictureElement) {
                await document.exitPictureInPicture();
                return;
            }

            await videoEl.requestPictureInPicture();
        } catch (e) {
            toast.error("Gagal membuka jendela mengambang kamera.", { autoClose: 2500 });
        }
    };

    return (
        <Card className="overflow-hidden border-zinc-100 shadow-sm">
            <div className="bg-zinc-800 aspect-video relative flex items-center justify-center">
                <Webcam
                    audio={!isSimulation}
                    ref={webcamRef}
                    mirrored={true}
                    onUserMedia={(stream) => {
                        setWebcamStream(stream);
                        if (!isSimulation) onUserMedia?.(stream);
                    }}
                    className="w-full h-full object-cover opacity-90"
                    screenshotFormat="image/jpeg"
                    videoConstraints={{
                        width: 480,
                        height: 360,
                        frameRate: 15,
                        facingMode: "user"
                    }}
                />

                <video
                    ref={pipVideoRef}
                    className="hidden"
                    muted
                    playsInline
                    autoPlay
                />

                <button
                    type="button"
                    onClick={handleTogglePiP}
                    className="absolute top-2 right-2 flex items-center gap-1 bg-white/90 hover:bg-white text-zinc-800 text-[10px] px-2 py-1 rounded-md font-bold border border-white/40 shadow-sm transition-colors"
                    title="Buka kamera sebagai jendela mengambang (PiP)"
                >
                    <PictureInPicture2 className="w-3.5 h-3.5" />
                    <span className="uppercase tracking-wider">PiP</span>
                </button>

                {!isSimulation ? (
                    <div className="absolute top-2 left-2 flex items-center gap-1 bg-red-600/90 text-white text-[10px] px-2 py-0.5 rounded-md uppercase font-bold animate-pulse">
                        <div className="w-1.5 h-1.5 bg-white rounded-full" /> AKTIF + AUDIO
                    </div>
                ) : (
                    <div className="absolute top-2 left-2 flex items-center gap-1 bg-red-500/90 text-white text-[10px] px-2 py-0.5 rounded-md uppercase font-bold">
                        <div className="w-1.5 h-1.5 bg-white rounded-full" /> KAMERA AKTIF (PREVIEW)
                    </div>
                )}

                {isLowLight && (
                    <div className="absolute bottom-2 left-2 flex items-center gap-1 bg-amber-500/95 text-white text-[10px] px-2 py-1 rounded-md uppercase font-bold shadow">
                        Pencahayaan kurang
                    </div>
                )}
            </div>
            <div className="p-3 bg-white flex flex-col items-center gap-0.5 border-t border-zinc-50">
                <span className="text-sm font-semibold text-zinc-700 truncate w-full text-center">{user?.name}</span>
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                    <div className={cn("w-1.5 h-1.5 rounded-full animate-pulse", isSimulation ? "bg-red-400" : "bg-green-500")} />
                    Peserta {isSimulation ? 'Simulasi' : 'Aktif'}
                </span>
            </div>
        </Card>
    );
};

export default ExamProctoringCard;

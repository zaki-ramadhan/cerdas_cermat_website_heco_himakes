import React, { useEffect, useState, useCallback } from "react";
import Webcam from 'react-webcam';
import { Card } from "@/components/ui";
import { PictureInPicture2 } from "lucide-react";
import { cn } from "@/utils/utils";
import { toast } from "react-toastify";
import { participantMicroLabelClass } from "@/utils/participantTypography";

const ExamProctoringCard = ({ webcamRef, onUserMedia, user, simulationMode, isLowLight = false, isMobileLimitedProctoring = false, onMediaTrackInterrupted = null }) => {
    const [webcamStream, setWebcamStream] = useState(null);
    const [isPipBusy, setIsPipBusy] = useState(false);
    const [isPipActive, setIsPipActive] = useState(false);
    const shouldAutoPiP = isMobileLimitedProctoring;

    const getPipVideoElement = useCallback(() => {
        const webcamVideo = webcamRef?.current?.video;
        return webcamVideo instanceof HTMLVideoElement ? webcamVideo : null;
    }, [webcamRef]);

    const handleTogglePiP = useCallback(async () => {
        if (isPipBusy) return;

        const videoEl = getPipVideoElement();
        if (!videoEl || !webcamStream) {
            toast.error("Kamera belum siap.", { autoClose: 2000 });
            return;
        }

        try {
            setIsPipBusy(true);

            if (!document.pictureInPictureEnabled || typeof videoEl.requestPictureInPicture !== 'function') {
                toast.warn("Browser tidak mendukung mode jendela mengambang (Picture-in-Picture).", { autoClose: 3000 });
                return;
            }

            if (document.pictureInPictureElement) {
                await document.exitPictureInPicture().catch(() => { /* ignore */ });
                setIsPipActive(false);
                return;
            }

            if (videoEl.readyState < 2) {
                await videoEl.play().catch(() => {});
            }

            if (videoEl.readyState < 2) {
                toast.error("Preview kamera belum siap untuk PiP.", { autoClose: 2500 });
                return;
            }

            await videoEl.requestPictureInPicture();
            setIsPipActive(true);
        } catch (e) {
            toast.error("Gagal membuka jendela mengambang kamera.", { autoClose: 2500 });
            setIsPipActive(false);
        } finally {
            setIsPipBusy(false);
        }
    }, [getPipVideoElement, isPipBusy, webcamStream]);

    useEffect(() => {
        const videoEl = getPipVideoElement();
        if (!videoEl) return;

        const onEnter = () => setIsPipActive(true);
        const onLeave = () => setIsPipActive(false);
        videoEl.addEventListener("enterpictureinpicture", onEnter);
        videoEl.addEventListener("leavepictureinpicture", onLeave);

        return () => {
            videoEl.removeEventListener("enterpictureinpicture", onEnter);
            videoEl.removeEventListener("leavepictureinpicture", onLeave);
            if (document.pictureInPictureElement === videoEl) {
                document.exitPictureInPicture().catch(() => { /* ignore */ });
            }
        };
    }, [getPipVideoElement]);

    useEffect(() => {
        if (!shouldAutoPiP || isPipActive || isPipBusy || !webcamStream) return;

        const timer = setTimeout(() => {
            handleTogglePiP().catch?.(() => {});
        }, 800);

        return () => clearTimeout(timer);
    }, [shouldAutoPiP, isPipActive, isPipBusy, webcamStream, handleTogglePiP]);

    const isMobileFloating = isMobileLimitedProctoring;

    return (
        <Card className={cn(
            "overflow-hidden border-zinc-100 shadow-sm",
            isMobileFloating && "fixed top-[88px] right-3 z-40 w-28 rounded-2xl shadow-xl md:static md:w-auto"
        )}>
            <div className={cn(
                "bg-zinc-800 relative flex items-center justify-center",
                isMobileFloating ? "aspect-[3/4]" : "aspect-video"
            )}>
                <Webcam
                    audio={simulationMode.shouldCaptureAudio}
                    ref={webcamRef}
                    mirrored={true}
                    onUserMedia={(stream) => {
                        setWebcamStream(stream);
                        if (typeof onMediaTrackInterrupted === 'function') {
                            stream.getVideoTracks?.().forEach((track) => {
                                track.onended = () => onMediaTrackInterrupted('camera');
                            });
                            stream.getAudioTracks?.().forEach((track) => {
                                track.onended = () => onMediaTrackInterrupted('microphone');
                            });
                        }
                        onUserMedia?.(stream);
                    }}
                    className="w-full h-full object-cover opacity-90"
                    screenshotFormat="image/jpeg"
                    videoConstraints={{
                        width: { ideal: 640 },
                        height: { ideal: 480 },
                        frameRate: { ideal: 24, max: 30 },
                        facingMode: "user"
                    }}
                />

                {!isMobileFloating && (
                    <button
                        type="button"
                        onClick={handleTogglePiP}
                        disabled={isPipBusy}
                        className={`absolute top-2 right-2 flex items-center gap-1 bg-white/90 hover:bg-white text-zinc-800 px-2 py-1 rounded-md border border-white/40 shadow-sm transition-colors disabled:opacity-60 disabled:cursor-wait ${participantMicroLabelClass}`}
                        title="Buka kamera sebagai jendela mengambang (PiP)"
                    >
                        <PictureInPicture2 className="w-3.5 h-3.5" />
                        <span className="uppercase tracking-wider">
                            {isPipBusy ? 'Memuat...' : isPipActive ? 'Tutup PiP' : 'PiP'}
                        </span>
                    </button>
                )}

                {!simulationMode.isSimulation ? (
                    <div className={`absolute top-2 left-2 flex items-center gap-1 bg-red-600/90 text-white px-2 py-0.5 rounded-md animate-pulse ${participantMicroLabelClass}`}>
                        <div className="w-1.5 h-1.5 bg-white rounded-full" /> AKTIF + AUDIO
                    </div>
                ) : simulationMode.isPreviewOnly ? (
                    <div className={`absolute top-2 left-2 flex items-center gap-1 bg-red-500/90 text-white px-2 py-0.5 rounded-md ${participantMicroLabelClass}`}>
                        <div className="w-1.5 h-1.5 bg-white rounded-full" /> KAMERA AKTIF (PREVIEW)
                    </div>
                ) : (
                    <div className={`absolute top-2 left-2 flex items-center gap-1 bg-amber-500/90 text-white px-2 py-0.5 rounded-md animate-pulse ${participantMicroLabelClass}`}>
                        <div className="w-1.5 h-1.5 bg-white rounded-full" /> SIMULASI QA + AUDIO
                    </div>
                )}

                {isLowLight && (
                    <div className={`absolute bottom-2 left-2 flex items-center gap-1 bg-amber-500/95 text-white px-2 py-1 rounded-md shadow ${participantMicroLabelClass}`}>
                        Pencahayaan kurang
                    </div>
                )}

                {isMobileLimitedProctoring && (
                    <div className={`absolute bottom-2 right-2 flex items-center gap-1 bg-blue-600/95 text-white px-2 py-1 rounded-md shadow ${participantMicroLabelClass}`}>
                        MOBILE LIMITED
                    </div>
                )}
            </div>
            <div className={cn("p-3 bg-white flex flex-col items-center gap-0.5 border-t border-zinc-50", isMobileFloating && "px-2 py-2")}>
                <span className="text-sm font-semibold text-zinc-700 truncate w-full text-center">{user?.name}</span>
                <span className={`${participantMicroLabelClass} text-zinc-400 flex items-center gap-1.5`}>
                    <div className={cn(
                        "w-1.5 h-1.5 rounded-full animate-pulse",
                        !simulationMode.isSimulation
                            ? "bg-green-500"
                            : simulationMode.isPreviewOnly
                                ? "bg-red-400"
                                : "bg-amber-500"
                    )} />
                    {!simulationMode.isSimulation
                        ? 'Peserta Aktif'
                        : simulationMode.isPreviewOnly
                            ? 'Peserta Simulasi'
                            : 'Simulasi QA Aktif'}
                </span>
            </div>
        </Card>
    );
};

export default ExamProctoringCard;

import React, { useEffect, useRef, useState, useCallback } from "react";
import Webcam from 'react-webcam';
import { Card } from "@/components/ui";
import { PictureInPicture2 } from "lucide-react";
import { cn } from "@/utils/utils";
import { toast } from "react-toastify";
import { participantMicroLabelClass } from "@/utils/participantTypography";

const ExamProctoringCard = ({ webcamRef, onUserMedia, user, simulationMode, isLowLight = false }) => {
    const [webcamStream, setWebcamStream] = useState(null);
    const pipVideoRef = useRef(null);
    const pipSourceVideoRef = useRef(null);
    const pipCanvasRef = useRef(null);
    const pipDrawFrameRef = useRef(null);
    const pipMirrorStreamRef = useRef(null);

    useEffect(() => {
        const v = pipVideoRef.current;
        if (!v) return;

        return () => {
            try { v.srcObject = null; } catch (e) { /* ignore */ }
        };
    }, [webcamStream]);

    const stopPipMirror = useCallback(() => {
        if (pipDrawFrameRef.current) {
            cancelAnimationFrame(pipDrawFrameRef.current);
            pipDrawFrameRef.current = null;
        }

        const pipVideo = pipVideoRef.current;
        const sourceVideo = pipSourceVideoRef.current;

        if (pipVideo) {
            try { pipVideo.pause?.(); } catch (e) { /* ignore */ }
            try { pipVideo.srcObject = null; } catch (e) { /* ignore */ }
        }

        if (sourceVideo) {
            try { sourceVideo.pause?.(); } catch (e) { /* ignore */ }
            try { sourceVideo.srcObject = null; } catch (e) { /* ignore */ }
        }

        if (pipMirrorStreamRef.current) {
            try { pipMirrorStreamRef.current.getTracks().forEach(t => t.stop()); } catch (e) { /* ignore */ }
            pipMirrorStreamRef.current = null;
        }
    }, []);

    const startPipMirror = useCallback(async (stream) => {
        const pipVideo = pipVideoRef.current;
        const sourceVideo = pipSourceVideoRef.current;
        if (!pipVideo || !sourceVideo) return false;

        const videoTrack = stream?.getVideoTracks?.()[0] || null;
        if (!videoTrack) return false;

        const settings = videoTrack.getSettings?.() || {};
        const width = Number(settings.width) || 480;
        const height = Number(settings.height) || 360;
        const fps = Number(settings.frameRate) || 24;

        if (!pipCanvasRef.current) pipCanvasRef.current = document.createElement("canvas");
        const canvas = pipCanvasRef.current;
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d", { willReadFrequently: false });
        if (!ctx) return false;

        sourceVideo.srcObject = stream;
        sourceVideo.muted = true;
        sourceVideo.playsInline = true;
        sourceVideo.autoplay = true;
        await sourceVideo.play().catch(() => {});

        const mirrorStream = canvas.captureStream(Math.min(30, Math.max(5, fps)));
        pipMirrorStreamRef.current = mirrorStream;

        pipVideo.srcObject = mirrorStream;
        pipVideo.muted = true;
        pipVideo.playsInline = true;
        pipVideo.autoplay = true;
        await pipVideo.play().catch(() => {});

        const targetFrameInterval = 1000 / Math.min(30, Math.max(12, fps));
        let lastDrawAt = 0;
        const drawFrame = (now) => {
            if (pipSourceVideoRef.current && pipSourceVideoRef.current.readyState >= 2) {
                if (now - lastDrawAt >= targetFrameInterval) {
                    lastDrawAt = now;
                    try {
                        ctx.save();
                        ctx.clearRect(0, 0, width, height);
                        ctx.translate(width, 0);
                        ctx.scale(-1, 1);
                        ctx.drawImage(pipSourceVideoRef.current, 0, 0, width, height);
                        ctx.restore();
                    } catch (e) {
                        // ignore draw errors and keep the loop alive
                    }
                }
            }
            pipDrawFrameRef.current = requestAnimationFrame(drawFrame);
        };
        pipDrawFrameRef.current = requestAnimationFrame(drawFrame);

        return true;
    }, []);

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
                await document.exitPictureInPicture().catch(() => { /* ignore */ });
                stopPipMirror();
                return;
            }

            stopPipMirror();
            const ok = await startPipMirror(webcamStream);
            if (!ok) {
                toast.error("Gagal memproses kamera untuk PiP.", { autoClose: 2500 });
                stopPipMirror();
                return;
            }

            await videoEl.requestPictureInPicture();
        } catch (e) {
            toast.error("Gagal membuka jendela mengambang kamera.", { autoClose: 2500 });
            stopPipMirror();
        }
    };

    useEffect(() => {
        const pipVideo = pipVideoRef.current;
        if (!pipVideo) return;

        const onLeave = () => stopPipMirror();
        pipVideo.addEventListener("leavepictureinpicture", onLeave);

        return () => {
            pipVideo.removeEventListener("leavepictureinpicture", onLeave);
            if (document.pictureInPictureElement === pipVideo) {
                document.exitPictureInPicture().catch(() => { /* ignore */ });
            }
            stopPipMirror();
        };
    }, [stopPipMirror]);

    return (
        <Card className="overflow-hidden border-zinc-100 shadow-sm">
            <div className="bg-zinc-800 aspect-video relative flex items-center justify-center">
                <Webcam
                    audio={simulationMode.shouldCaptureAudio}
                    ref={webcamRef}
                    mirrored={true}
                    onUserMedia={(stream) => {
                        setWebcamStream(stream);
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

                <video
                    ref={pipSourceVideoRef}
                    muted
                    playsInline
                    autoPlay
                    style={{
                        position: "fixed",
                        right: 0,
                        bottom: 0,
                        width: 160,
                        height: 120,
                        opacity: 0.001,
                        pointerEvents: "none",
                        zIndex: -1,
                    }}
                />

                <video
                    ref={pipVideoRef}
                    muted
                    playsInline
                    autoPlay
                    style={{
                        position: "fixed",
                        right: 0,
                        bottom: 0,
                        width: 160,
                        height: 120,
                        opacity: 0.001,
                        pointerEvents: "none",
                        zIndex: -1,
                    }}
                />

                <button
                    type="button"
                    onClick={handleTogglePiP}
                    className={`absolute top-2 right-2 flex items-center gap-1 bg-white/90 hover:bg-white text-zinc-800 px-2 py-1 rounded-md border border-white/40 shadow-sm transition-colors ${participantMicroLabelClass}`}
                    title="Buka kamera sebagai jendela mengambang (PiP)"
                >
                    <PictureInPicture2 className="w-3.5 h-3.5" />
                    <span className="uppercase tracking-wider">PiP</span>
                </button>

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
            </div>
            <div className="p-3 bg-white flex flex-col items-center gap-0.5 border-t border-zinc-50">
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

import React from "react";
import Webcam from 'react-webcam';
import { Card } from "@/components/ui";
import { cn } from "@/utils/utils";
import { participantMicroLabelClass } from "@/utils/participantTypography";

const ExamProctoringCard = ({ webcamRef, onUserMedia, user, simulationMode, isLowLight = false, isMobileLimitedProctoring = false, onMediaTrackInterrupted = null }) => {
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

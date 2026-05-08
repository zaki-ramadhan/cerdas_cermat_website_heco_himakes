import React from "react";
import Webcam from 'react-webcam';
import { Card } from "@/components/ui";
import { cn } from "@/utils/utils";
import { participantMicroLabelClass } from "@/utils/participantTypography";

const ExamProctoringCard = ({ webcamRef, onUserMedia, user, simulationMode, isLowLight = false, isMobileLimitedProctoring = false, onMediaTrackInterrupted = null }) => {
    const isMobileFloating = isMobileLimitedProctoring;
    const statusLabel = !simulationMode.isSimulation
        ? 'Peserta Aktif'
        : simulationMode.isPreviewOnly
            ? 'Peserta Simulasi'
            : 'Simulasi QA Aktif';
    const mobileVideoContainerClass = isMobileFloating
        ? "aspect-square rounded-2xl overflow-hidden"
        : "aspect-video";

    return (
        <Card className={cn(
            "overflow-hidden border-zinc-100 shadow-sm",
            isMobileFloating && "fixed bottom-28 right-3 z-40 w-20 rounded-2xl shadow-xl pointer-events-none md:static md:w-auto md:pointer-events-auto"
        )}>
            <div className={cn(
                "bg-zinc-800 relative flex items-center justify-center",
                mobileVideoContainerClass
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
                    className={cn(
                        "w-full h-full object-cover opacity-90",
                        isMobileFloating ? "object-[center_top]" : ""
                    )}
                    screenshotFormat="image/jpeg"
                    videoConstraints={{
                        width: { ideal: 640 },
                        height: { ideal: 480 },
                        frameRate: { ideal: 24, max: 30 },
                        facingMode: "user"
                    }}
                />
                {!simulationMode.isSimulation ? (
                    <div className={cn(
                        `absolute flex items-center gap-1 bg-red-600/90 text-white rounded-md animate-pulse ${participantMicroLabelClass}`,
                        isMobileFloating ? "top-1 left-1 px-1 py-0.5 text-[8px]" : "top-2 left-2 px-2 py-0.5"
                    )}>
                        <div className="w-1.5 h-1.5 bg-white rounded-full" /> {isMobileFloating ? 'REC' : 'AKTIF + AUDIO'}
                    </div>
                ) : simulationMode.isPreviewOnly ? (
                    <div className={cn(
                        `absolute flex items-center gap-1 bg-red-500/90 text-white rounded-md ${participantMicroLabelClass}`,
                        isMobileFloating ? "top-1 left-1 px-1 py-0.5 text-[8px]" : "top-2 left-2 px-2 py-0.5"
                    )}>
                        <div className="w-1.5 h-1.5 bg-white rounded-full" /> {isMobileFloating ? 'PREVIEW' : 'KAMERA AKTIF (PREVIEW)'}
                    </div>
                ) : (
                    <div className={cn(
                        `absolute flex items-center gap-1 bg-amber-500/90 text-white rounded-md animate-pulse ${participantMicroLabelClass}`,
                        isMobileFloating ? "top-1 left-1 px-1 py-0.5 text-[8px]" : "top-2 left-2 px-2 py-0.5"
                    )}>
                        <div className="w-1.5 h-1.5 bg-white rounded-full" /> {isMobileFloating ? 'SIM' : 'SIMULASI QA + AUDIO'}
                    </div>
                )}

                {isLowLight && (
                    <div className={cn(
                        `absolute flex items-center gap-1 bg-amber-500/95 text-white rounded-md shadow ${participantMicroLabelClass}`,
                        isMobileFloating ? "bottom-1 left-1 px-1 py-0.5 text-[8px]" : "bottom-2 left-2 px-2 py-1"
                    )}>
                        {isMobileFloating ? 'LOW' : 'Pencahayaan kurang'}
                    </div>
                )}

                {isMobileLimitedProctoring && (
                    <div className={`absolute top-1 right-1 flex items-center gap-1 bg-blue-600/95 text-white px-1 py-0.5 rounded-md shadow ${participantMicroLabelClass} text-[8px]`}>
                        AKTIF
                    </div>
                )}
            </div>
            <div className={cn(
                "p-3 bg-white flex flex-col items-center gap-0.5 border-t border-zinc-50",
                isMobileFloating ? "px-1.5 py-1" : ""
            )}>
                {!isMobileFloating && (
                    <span className="text-sm font-semibold text-zinc-700 truncate w-full text-center">{user?.name}</span>
                )}
                <span className={`${participantMicroLabelClass} text-zinc-400 flex items-center gap-1.5`}>
                    <div className={cn(
                        "w-1.5 h-1.5 rounded-full animate-pulse",
                        !simulationMode.isSimulation
                            ? "bg-green-500"
                            : simulationMode.isPreviewOnly
                                ? "bg-red-400"
                                : "bg-amber-500"
                    )} />
                    {isMobileFloating ? 'Aktif' : statusLabel}
                </span>
            </div>
        </Card>
    );
};

export default ExamProctoringCard;
